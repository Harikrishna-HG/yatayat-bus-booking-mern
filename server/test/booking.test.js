const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { createApp, startDb, stopDb, clearDb, validBus, loginAs, request, addTripAs, book, TRIP_DATE: DATE } = require('./helpers');
const Booking = require('../models/booking-model');
const Payment = require('../models/payment-model');
const Refund = require('../models/refund-model');
const Trip = require('../models/trip-model');
const { sweep } = require('../jobs/sweeper');
const migrate = require('../scripts/db-migrate');

let app;
let admin;

before(startDb);
after(stopDb);
beforeEach(async () => {
  await clearDb();
  app = createApp();
  admin = await loginAs(app, { email: 'admin@example.com', isAdmin: true });
});

const addTrip = (changes) => addTripAs(admin, changes);
const payCash = (booking) => admin.post(`/api/admin/bookings/${booking._id}/cash`).expect(200);
const runOut = (booking) => {
  const past = new Date(Date.now() - 1000);
  return Promise.all([
    Booking.updateOne({ _id: booking._id }, { heldUntil: past }),
    Trip.updateOne({ _id: booking.trip }, { $set: { 'reservations.$[mine].heldUntil': past } }, { arrayFilters: [{ 'mine.booking': booking._id }] }),
  ]);
};
const takenSeats = async (trip) => (await request(app).get(`/api/trips/${trip._id}`).expect(200)).body.takenSeats;
const depart = (trip) => Promise.all([
  Trip.updateOne({ _id: trip._id }, { departureAt: new Date(Date.now() - 1000) }),
  Booking.updateMany({ trip: trip._id }, { departureAt: new Date(Date.now() - 1000) }),
]);

test('only admins can manage routes and trips', async () => {
  const { trip, body, route } = await addTrip();
  const customer = await loginAs(app);
  for (const [agent, status] of [[request(app), 401], [customer, 403]]) {
    await agent.post('/api/routes').send({ from: 'A', to: 'B' }).expect(status);
    await agent.delete(`/api/routes/${route._id}`).expect(status);
    await agent.post('/api/trips').send(body).expect(status);
    await agent.post(`/api/trips/${trip._id}/cancel`).expect(status);
    await agent.get('/api/admin/bookings').expect(status);
    await agent.get('/api/admin/trips').expect(status);
    await agent.get(`/api/admin/trips/${trip._id}`).expect(status);
  }
});

test('routes: rejects duplicates and identical places', async () => {
  await admin.post('/api/routes').send({ from: 'Pokhara', to: 'Kathmandu' }).expect(201);
  await admin.post('/api/routes').send({ from: 'pokhara', to: 'KATHMANDU' }).expect(409);
  await admin.post('/api/routes').send({ from: 'Pokhara', to: 'pokhara' }).expect(422);
});

test('trips: rejects bad input, past departures and a double-used bus', async () => {
  const { body } = await addTrip();
  await admin.post('/api/trips').send(body).expect(409);
  await admin.post('/api/trips').send({ ...body, date: '2020-01-01' }).expect(422);
  await admin.post('/api/trips').send({ ...body, date: '2099-02-30' }).expect(422);
  await admin.post('/api/trips').send({ ...body, time: '25:00' }).expect(422);
  await admin.post('/api/trips').send({ ...body, price: '' }).expect(422);
  await admin.post('/api/trips').send({ ...body, busId: '507f1f77bcf86cd799439011' }).expect(404);
});

test('trip times are Nepal time', async () => {
  const { trip } = await addTrip();
  assert.equal((await Trip.findById(trip._id)).departureAt.toISOString(), `${DATE}T01:45:00.000Z`);
});

test('search ignores case, and hides other days, cancelled and departed trips', async () => {
  const { trip } = await addTrip();
  const search = async (from, date = DATE) =>
    (await request(app).get('/api/trips').query({ from, to: 'kathmandu', date }).expect(200)).body;
  const [found] = await search('MAHENDRANAGAR');
  assert.equal(found.availableSeats, 10);
  assert.equal(found.bus.busnumber, validBus.busnumber);
  assert.equal(found.reservations, undefined);
  assert.equal((await search('Mahendranagar', '2099-01-01')).length, 0);
  await depart(trip);
  assert.equal((await search('Mahendranagar')).length, 0);
  await request(app).get('/api/trips?from=a&to=b&date=nope').expect(400);
  await request(app).get('/api/trips?from[$gt]=&to=b&date=2099-01-01').expect(400);
});

test('books seats at the price the server holds', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  const res = await book(customer, trip, [4, 2], { totalPrice: 1, price: 1, status: 'cancelled' }).expect(201);
  assert.equal(res.body.totalPrice, 1000);
  assert.equal(res.body.status, 'held');
  assert.ok(new Date(res.body.heldUntil) > new Date());
  assert.equal(res.body.ticketNumber, undefined);
  assert.deepEqual(res.body.seats, [2, 4]);
  assert.deepEqual(await takenSeats(trip), [2, 4]);
});

test('booking needs a login and valid seats', async () => {
  const { trip } = await addTrip();
  await book(request(app), trip, [1]).expect(401);
  const customer = await loginAs(app);
  for (const seats of [[], [0], [1, 1], [1.5], ['1'], [11], [1, 2, 3, 4, 5, 6, 7], { $gt: 0 }]) {
    await book(customer, trip, seats).expect(422);
  }
  await book(customer, { _id: '507f1f77bcf86cd799439011' }, [1]).expect(404);
  assert.equal(await Booking.countDocuments(), 0);
});

test('20 people racing for one seat: exactly one gets it', async () => {
  const { trip } = await addTrip();
  const people = await Promise.all(Array.from({ length: 5 }, (_, i) => loginAs(app, { email: `p${i}@example.com` })));
  const results = await Promise.all(Array.from({ length: 20 }, (_, i) => book(people[i % 5], trip, [7])));
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  assert.equal(results.filter((r) => r.status === 409).length, 19);
  assert.deepEqual(await takenSeats(trip), [7]);
  assert.equal(await Booking.countDocuments(), 1);
});

test('racing for overlapping seats never gives a partial booking', async () => {
  const { trip } = await addTrip();
  const people = await Promise.all(Array.from({ length: 6 }, (_, i) => loginAs(app, { email: `p${i}@example.com` })));
  const wanted = [[1, 2, 3], [3, 4], [4, 5, 6], [6, 7], [7, 8, 9], [9, 10, 1]];
  await Promise.all(wanted.map((seats, i) => book(people[i], trip, seats)));
  const sold = (await Booking.find({ status: 'held' })).flatMap((b) => [...b.seats]).sort((a, b) => a - b);
  assert.equal(new Set(sold).size, sold.length);
  assert.deepEqual(await takenSeats(trip), sold);
});

test('limits how many seats one customer can hold on a trip', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  await book(customer, trip, [1, 2, 3, 4]).expect(201);
  await book(customer, trip, [5, 6, 7]).expect(409);
  await book(customer, trip, [5, 6]).expect(201);
});

test('cancelling frees the seats, and repeating it is harmless', async () => {
  const { trip } = await addTrip();
  const first = await loginAs(app);
  const second = await loginAs(app, { email: 'second@example.com' });
  const booking = (await book(first, trip, [1, 2]).expect(201)).body;
  await first.post(`/api/bookings/${booking._id}/cancel`).expect(200);
  await book(second, trip, [2]).expect(201);
  await first.post(`/api/bookings/${booking._id}/cancel`).expect(200);
  assert.deepEqual(await takenSeats(trip), [2]);
});

test('customers only see and cancel their own bookings', async () => {
  const { trip } = await addTrip();
  const owner = await loginAs(app);
  const other = await loginAs(app, { email: 'other@example.com' });
  const booking = (await book(owner, trip, [1]).expect(201)).body;
  await other.post(`/api/bookings/${booking._id}/cancel`).expect(404);
  assert.equal((await other.get('/api/bookings/mine').expect(200)).body.length, 0);
  assert.equal((await owner.get('/api/bookings/mine').expect(200)).body.length, 1);
  await request(app).get('/api/bookings/mine').expect(401);
  await admin.post(`/api/bookings/${booking._id}/cancel`).expect(200);
});

test('a departed trip cannot be booked, or cancelled by the customer', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  const booking = (await book(customer, trip, [1]).expect(201)).body;
  await depart(trip);
  await book(customer, trip, [2]).expect(409);
  await customer.post(`/api/bookings/${booking._id}/cancel`).expect(409);
});

test('cancelling a trip cancels its bookings and stops new ones', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  await book(customer, trip, [1]).expect(201);
  await admin.post(`/api/trips/${trip._id}/cancel`).expect(200);
  await book(customer, trip, [2]).expect(404);
  assert.equal((await customer.get('/api/bookings/mine')).body[0].status, 'cancelled');
});

test('a trip cancelled while seats are being claimed leaves nothing confirmed', async () => {
  const { trip } = await addTrip();
  const people = await Promise.all(Array.from({ length: 6 }, (_, i) => loginAs(app, { email: `p${i}@example.com` })));
  const early = (await book(people[0], trip, [9]).expect(201)).body;
  await Promise.all([
    ...people.map((person, i) => book(person, trip, [i + 1])),
    admin.post(`/api/admin/bookings/${early._id}/cash`),
    admin.post(`/api/trips/${trip._id}/cancel`).expect(200),
  ]);
  assert.equal(await Booking.countDocuments({ status: 'confirmed' }), 0);
  await sweep();
  assert.equal(await Booking.countDocuments({ status: mongoose.trusted({ $in: ['held', 'payment_pending'] }) }), 0);
  assert.equal((await Trip.findById(trip._id)).reservations.length, 0);
});

test('a failure while confirming never double-sells, and the payment still counts afterwards', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  const booking = (await book(customer, trip, [1]).expect(201)).body;
  const log = mock.method(console, 'error', () => {});
  const original = Booking.findOneAndUpdate;
  // The seats are claimed for good, then the connection drops before the booking is updated.
  const confirm = mock.method(Booking, 'findOneAndUpdate', function (filter, update, ...rest) {
    if (update.status === 'confirmed') throw new Error('connection lost');
    return original.call(this, filter, update, ...rest);
  });
  await admin.post(`/api/admin/bookings/${booking._id}/cash`).expect(500);
  confirm.mock.restore();
  log.mock.restore();

  await book(admin, trip, [1]).expect(409);
  await Payment.collection.updateMany({}, { $set: { createdAt: new Date(Date.now() - 120_000) } });
  await sweep();
  assert.equal((await Booking.findById(booking._id)).status, 'confirmed');
  assert.deepEqual(await takenSeats(trip), [1]);
});

test('a hold that runs out frees the seat at once, without waiting for the sweeper', async () => {
  const { trip } = await addTrip();
  const first = await loginAs(app);
  const second = await loginAs(app, { email: 'second@example.com' });
  const late = (await book(first, trip, [1, 2]).expect(201)).body;
  await book(second, trip, [2]).expect(409);
  await runOut(late);
  assert.deepEqual(await takenSeats(trip), []);
  const winner = (await book(second, trip, [2]).expect(201)).body;

  await sweep();
  assert.equal((await Booking.findById(late._id)).status, 'expired');
  assert.equal((await Booking.findById(winner._id)).status, 'held');
  assert.deepEqual(await takenSeats(trip), [2]);
  await admin.post(`/api/admin/bookings/${late._id}/cash`).expect(409);
});

test('10 people racing for a seat whose hold just ran out: exactly one gets it', async () => {
  const { trip } = await addTrip();
  await runOut((await book(admin, trip, [5]).expect(201)).body);
  const people = await Promise.all(Array.from({ length: 5 }, (_, i) => loginAs(app, { email: `p${i}@example.com` })));
  const results = await Promise.all([
    ...Array.from({ length: 10 }, (_, i) => book(people[i % 5], trip, [5])),
    sweep(),
  ]);
  assert.equal(results.filter((r) => r?.status === 201).length, 1);
  assert.equal((await Trip.findById(trip._id)).reservations.length, 1);
});

test('the seat limit holds when one person books in parallel', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  await Promise.all([[1, 2], [3, 4], [5, 6], [7, 8], [9, 10]].map((seats) => book(customer, trip, seats)));
  assert.ok((await takenSeats(trip)).length <= 6);
});

test('repeating a request with the same id books only once', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  const requestId = crypto.randomUUID();
  const results = await Promise.all(Array.from({ length: 5 }, () => book(customer, trip, [3], { requestId })));
  const ids = results.filter((r) => r.status === 201).map((r) => r.body._id);
  assert.ok(ids.length >= 1);
  assert.equal(new Set(ids).size, 1);
  assert.equal((await book(customer, trip, [3], { requestId }).expect(201)).body._id, ids[0]);
  assert.equal(await Booking.countDocuments(), 1);
});

test('a free trip is confirmed without a payment', async () => {
  const { trip } = await addTrip({ price: 0 });
  const booking = (await book(await loginAs(app), trip, [1]).expect(201)).body;
  assert.equal(booking.status, 'confirmed');
  assert.match(booking.ticketNumber, /^TK-/);
  assert.equal(booking.ticketCode, undefined);
});

// Runs `action` right after the seats are claimed for good and before the booking is confirmed.
const beforeConfirming = (action) => {
  const original = Booking.findOneAndUpdate;
  const hook = mock.method(Booking, 'findOneAndUpdate', async function (filter, update, ...rest) {
    if (update.status === 'confirmed') {
      hook.mock.restore();
      await action(filter._id);
    }
    return original.call(this, filter, update, ...rest);
  });
};

test('a cancellation in the middle of a confirmation gives the seats back', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  const booking = (await book(customer, trip, [1, 2]).expect(201)).body;
  // The confirmation has read the booking, and is about to claim the seats for good.
  const original = Trip.updateOne;
  const hook = mock.method(Trip, 'updateOne', async function (filter, update, ...rest) {
    if (Array.isArray(update) && update[0].$set.reservations.$concatArrays[1][0].heldUntil === null) {
      hook.mock.restore();
      await customer.post(`/api/bookings/${booking._id}/cancel`).expect(200);
    }
    return original.call(this, filter, update, ...rest);
  });
  await admin.post(`/api/admin/bookings/${booking._id}/cash`).expect(409);
  assert.equal((await Booking.findById(booking._id)).status, 'cancelled');
  assert.deepEqual(await takenSeats(trip), []);
  assert.equal(await Refund.countDocuments(), 1);
});

test('a crash while confirming a free trip does not block its seats', async () => {
  const { trip } = await addTrip({ price: 0 });
  const customer = await loginAs(app);
  const log = mock.method(console, 'error', () => {});
  beforeConfirming(() => { throw new Error('connection lost'); });
  await book(customer, trip, [1]).expect(500);
  log.mock.restore();
  await Booking.updateMany({}, { heldUntil: new Date(Date.now() - 1000) });
  await sweep();
  assert.equal((await Booking.findOne()).status, 'confirmed');
  assert.deepEqual(await takenSeats(trip), [1]);
});

test('refund follows the cancellation rules', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  const cancelAfter = async (hours, seat) => {
    const booking = (await book(customer, trip, [seat]).expect(201)).body;
    await payCash(booking);
    await Booking.updateOne({ _id: booking._id }, { departureAt: new Date(Date.now() + hours * 3600_000) });
    const quote = (await customer.get(`/api/bookings/${booking._id}`).expect(200)).body.refundQuote;
    const { body } = await customer.post(`/api/bookings/${booking._id}/cancel`).expect(200);
    assert.equal(body.refundAmount, quote);
    await customer.post(`/api/bookings/${booking._id}/cancel`).expect(200);
    return body.refundAmount;
  };
  assert.deepEqual([await cancelAfter(25, 1), await cancelAfter(5, 2), await cancelAfter(1, 3)], [500, 250, 0]);
  assert.deepEqual((await Refund.find().sort({ _id: 1 })).map((r) => [r.amount, r.status]), [[500, 'requested'], [250, 'requested']]);
});

test('a cancelled trip owes every paying passenger the full fare', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  await payCash((await book(customer, trip, [1, 2]).expect(201)).body);
  await book(customer, trip, [3]).expect(201); // never paid
  await admin.post(`/api/trips/${trip._id}/cancel`).expect(200);
  await admin.post(`/api/trips/${trip._id}/cancel`).expect(200);
  assert.deepEqual((await Refund.find()).map((r) => r.amount), [1000]);
});

test('old data is migrated without losing bookings', async () => {
  const { trip } = await addTrip();
  const owner = new mongoose.Types.ObjectId();
  const old = (status, seat) => ({
    _id: new mongoose.Types.ObjectId(), user: owner, trip: new mongoose.Types.ObjectId(trip._id), passengerName: 'Old', phone: '9800000000',
    seats: [seat], totalPrice: 500, status, from: 'A', to: 'B', date: DATE, time: '07:30', departureAt: new Date(`${DATE}T01:45:00Z`), busnumber: 'X',
  });
  const [sold, stuck] = [old('confirmed', 1), old('pending', 2)];
  await Booking.collection.insertMany([sold, stuck]);
  await Trip.collection.updateOne({ _id: sold.trip }, { $set: { reservations: [{ seat: 1, booking: sold._id }, { seat: 2, booking: stuck._id }] } });

  await migrate(false, () => {});
  assert.equal(await Booking.collection.countDocuments({ status: 'pending' }), 1);
  await migrate(true, () => {});
  await migrate(true, () => {});
  const after = await Booking.findById(sold._id).select('+ticketCode');
  assert.ok(after.reference && after.ticketNumber && after.ticketCode);
  assert.equal((await Booking.findById(stuck._id)).status, 'failed');
  assert.deepEqual(await takenSeats(trip), [1]);
  assert.ok((await Trip.findById(trip._id)).reservations[0].user.equals(owner));
});

test('buses and routes with upcoming trips cannot be deleted', async () => {
  const { trip, bus, route } = await addTrip();
  await admin.delete(`/api/bus/${bus._id}`).expect(409);
  await admin.delete(`/api/routes/${route._id}`).expect(409);
  await admin.post(`/api/trips/${trip._id}/cancel`).expect(200);
  await admin.delete(`/api/bus/${bus._id}`).expect(200);
  await admin.delete(`/api/routes/${route._id}`).expect(200);
  assert.equal((await admin.get('/api/admin/trips').expect(200)).body[0].bus, null);
});

test('admin lists and totals', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  const booking = (await book(customer, trip, [1, 2]).expect(201)).body;
  await payCash((await book(customer, trip, [3]).expect(201)).body);
  await customer.post(`/api/bookings/${booking._id}/cancel`).expect(200);

  assert.equal((await admin.get('/api/admin/bookings').expect(200)).headers['x-total-count'], '2');
  assert.equal((await admin.get('/api/admin/bookings?status=confirmed').expect(200)).body.length, 1);
  await admin.get('/api/admin/bookings?status[$ne]=x').expect(400);
  const detail = (await admin.get(`/api/admin/trips/${trip._id}`).expect(200)).body;
  assert.deepEqual(detail.bookings.map((b) => b.seats), [[3]]);
  const stats = (await admin.get('/api/admin/stats').expect(200)).body;
  assert.deepEqual([stats.bookings, stats.passengers, stats.routes], [1, 1, 1]);
});
