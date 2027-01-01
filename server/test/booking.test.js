const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { createApp, startDb, stopDb, clearDb, validBus, loginAs, request } = require('./helpers');
const Booking = require('../models/booking-model');
const Bus = require('../models/bus-model');
const Route = require('../models/route-model');
const Trip = require('../models/trip-model');

const passenger = { passengerName: 'Asha', phone: '9800000000' };
const DATE = `${new Date().getUTCFullYear() + 1}-03-10`;
let app;
let admin;

before(startDb);
after(stopDb);
beforeEach(async () => {
  await clearDb();
  app = createApp();
  admin = await loginAs(app, { email: 'admin@example.com', isAdmin: true });
});

const addTrip = async (changes = {}) => {
  const bus = await Bus.create({ ...validBus, seats: 10 });
  const route = await Route.create({ from: 'Mahendranagar', to: 'Kathmandu' });
  const body = { busId: String(bus._id), routeId: String(route._id), date: DATE, time: '07:30', price: '500', ...changes };
  return { bus, route, body, trip: (await admin.post('/api/trips').send(body).expect(201)).body };
};
const book = (agent, trip, seats, extra = {}) =>
  agent.post('/api/bookings').send({ tripId: trip._id, seats, ...passenger, ...extra });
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
  assert.equal(res.body.status, 'confirmed');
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
  const sold = (await Booking.find({ status: 'confirmed' })).flatMap((b) => [...b.seats]).sort((a, b) => a - b);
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
  await Promise.all([
    ...people.map((person, i) => book(person, trip, [i + 1])),
    admin.post(`/api/trips/${trip._id}/cancel`).expect(200),
  ]);
  assert.equal(await Booking.countDocuments({ status: 'confirmed' }), 0);
});

test('a failure after claiming seats never double-sells, and can be cancelled', async () => {
  const { trip } = await addTrip();
  const customer = await loginAs(app);
  const log = mock.method(console, 'error', () => {});
  const confirm = mock.method(Booking, 'findOneAndUpdate', () => { throw new Error('connection lost'); });
  await book(customer, trip, [1]).expect(500);
  confirm.mock.restore();
  log.mock.restore();

  await book(admin, trip, [1]).expect(409);
  const [stuck] = (await customer.get('/api/bookings/mine')).body;
  assert.equal(stuck.status, 'pending');
  await customer.post(`/api/bookings/${stuck._id}/cancel`).expect(200);
  await book(admin, trip, [1]).expect(201);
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
  await book(customer, trip, [3]).expect(201);
  await customer.post(`/api/bookings/${booking._id}/cancel`).expect(200);

  assert.equal((await admin.get('/api/admin/bookings').expect(200)).headers['x-total-count'], '2');
  assert.equal((await admin.get('/api/admin/bookings?status=confirmed').expect(200)).body.length, 1);
  await admin.get('/api/admin/bookings?status[$ne]=x').expect(400);
  const detail = (await admin.get(`/api/admin/trips/${trip._id}`).expect(200)).body;
  assert.deepEqual(detail.bookings.map((b) => b.seats), [[3]]);
  const stats = (await admin.get('/api/admin/stats').expect(200)).body;
  assert.deepEqual([stats.bookings, stats.passengers, stats.routes], [1, 1, 1]);
});
