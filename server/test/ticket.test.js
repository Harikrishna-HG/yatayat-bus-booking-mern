const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createApp, startDb, stopDb, clearDb, loginAs, addTripAs, book, request } = require('./helpers');
const Booking = require('../models/booking-model');
const Bus = require('../models/bus-model');

let app;
let admin;
let customer;
let booking;
let bus;

before(startDb);
after(stopDb);
beforeEach(async () => {
  await clearDb();
  app = createApp();
  admin = await loginAs(app, { email: 'admin@example.com', isAdmin: true });
  customer = await loginAs(app);
  const added = await addTripAs(admin, { boardingPoints: ['Bus park'] });
  bus = added.bus;
  booking = (await book(customer, added.trip, [1, 2], { passengerName: 'कृष्ण Gautam', boardingPoint: 'Bus park' }).expect(201)).body;
});

const payCash = () => admin.post(`/api/admin/bookings/${booking._id}/cash`).expect(200);
const scan = (code, checkIn = false) => admin.post('/api/admin/tickets/verify').send({ code, checkIn });
const departIn = (hours) => Booking.updateOne({ _id: booking._id }, { departureAt: new Date(Date.now() + hours * 3600_000), arrivalAt: null });
const download = (agent) => agent.get(`/api/bookings/${booking._id}/ticket.pdf`).buffer(true).parse((res, done) => {
  const chunks = [];
  res.on('data', (chunk) => chunks.push(chunk)).on('end', () => done(null, Buffer.concat(chunks)));
});

test('there is no ticket before the booking is paid, or after it is cancelled', async () => {
  await customer.get(`/api/bookings/${booking._id}/ticket`).expect(409);
  await payCash();
  await customer.get(`/api/bookings/${booking._id}/ticket`).expect(200);
  await customer.post(`/api/bookings/${booking._id}/cancel`).expect(200);
  await customer.get(`/api/bookings/${booking._id}/ticket.pdf`).expect(409);
});

test('only the owner can open the ticket, and lists never show its code', async () => {
  await payCash();
  const { ticketCode } = await Booking.findById(booking._id).select('+ticketCode');
  const other = await loginAs(app, { email: 'other@example.com' });
  for (const path of ['', '/ticket', '/ticket.pdf']) {
    await other.get(`/api/bookings/${booking._id}${path}`).expect(404);
    await request(app).get(`/api/bookings/${booking._id}${path}`).expect(401);
  }
  const ticket = (await customer.get(`/api/bookings/${booking._id}/ticket`).expect(200)).body;
  assert.match(ticket.qr, /^data:image\/png;base64,/);
  for (const [agent, path] of [[customer, '/bookings/mine'], [customer, `/bookings/${booking._id}`], [admin, '/admin/bookings'], [admin, `/admin/bookings/${booking._id}`]]) {
    assert.ok(!(await agent.get(`/api${path}`).expect(200)).text.includes(ticketCode), path);
  }
});

test('the PDF is a real PDF, also with a Nepali name', async () => {
  await payCash();
  const res = await download(customer).expect(200);
  assert.equal(res.headers['content-type'], 'application/pdf');
  assert.equal(res.body.subarray(0, 5).toString(), '%PDF-');
  assert.ok(res.body.length > 5000);
});

test('a ticket boards once, near departure, and not after a cancellation', async () => {
  const { body } = await payCash();
  const { ticketCode } = await Booking.findById(booking._id).select('+ticketCode');
  await customer.post('/api/admin/tickets/verify').send({ code: ticketCode }).expect(403);
  await scan('nothing').expect(404);
  await scan({ $gt: '' }).expect(422);
  assert.equal((await scan(ticketCode).expect(200)).body.valid, true);
  assert.equal((await scan(ticketCode, true)).body.valid, false); // months too early
  await departIn(1);
  const scans = await Promise.all([1, 2, 3].map(() => scan(body.ticketNumber.toLowerCase(), true)));
  assert.equal(scans.filter((r) => r.body.valid).length, 1);
  await customer.post(`/api/bookings/${booking._id}/cancel`).expect(409);
  await admin.post(`/api/bookings/${booking._id}/cancel`).expect(200);
  assert.equal((await scan(ticketCode)).body.valid, false);
});

test('reviews: once, after the trip, by the passenger, and the average follows', async () => {
  const review = (agent, rating) => agent.post(`/api/bookings/${booking._id}/review`).send({ rating, comment: '<b>Good</b>' });
  await payCash();
  await review(customer, 5).expect(409);
  await departIn(-2);
  await review(customer, 6).expect(422);
  await review(await loginAs(app, { email: 'other@example.com' }), 1).expect(404);
  const saved = (await review(customer, 4).expect(201)).body;
  await review(customer, 5).expect(409);
  assert.deepEqual((await request(app).get(`/api/bus/${bus._id}/reviews`).expect(200)).body.map((r) => [r.name, r.rating]), [['Test', 4]]);
  assert.equal((await Bus.findById(bus._id)).rating, 4);
  await admin.put(`/api/admin/reviews/${saved._id}`).send({ hidden: true }).expect(200);
  assert.equal((await Bus.findById(bus._id)).ratingCount, 0);
  assert.equal((await request(app).get(`/api/bus/${bus._id}/reviews`)).body.length, 0);
});

test('my bookings can be split into upcoming, past and cancelled', async () => {
  const count = async (view) => (await customer.get(`/api/bookings/mine?view=${view}`).expect(200)).body.length;
  await payCash();
  assert.deepEqual([await count('upcoming'), await count('past'), await count('cancelled')], [1, 0, 0]);
  await departIn(-1);
  assert.deepEqual([await count('upcoming'), await count('past'), await count('cancelled')], [0, 1, 0]);
  await customer.get('/api/bookings/mine?view=other').expect(400);
});
