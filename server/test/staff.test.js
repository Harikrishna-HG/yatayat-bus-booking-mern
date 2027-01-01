const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createApp, startDb, stopDb, clearDb, validBus, loginAs, addTripAs, book, request, User, TRIP_DATE } = require('./helpers');
const AuditLog = require('../models/audit-log-model');
const Booking = require('../models/booking-model');
const Bus = require('../models/bus-model');
const Operator = require('../models/operator-model');

let app;
let admin;
let red;
let blue;
let redStaff;
let blueStaff;

before(startDb);
after(stopDb);
beforeEach(async () => {
  await clearDb();
  app = createApp();
  [red, blue] = await Operator.create([{ name: 'Red Bus', phone: '9800000001' }, { name: 'Blue Bus', phone: '9800000002' }]);
  admin = await loginAs(app, { email: 'admin@example.com', isAdmin: true });
  redStaff = await loginAs(app, { email: 'red@example.com', operator: red._id });
  blueStaff = await loginAs(app, { email: 'blue@example.com', operator: blue._id });
});

test('staff of one company cannot see or change anything of another', async () => {
  const { bus, trip } = await addTripAs(redStaff, {}, { operator: red._id });
  const customer = await loginAs(app);
  const booking = (await book(customer, trip, [1]).expect(201)).body;
  const paid = (await redStaff.post(`/api/admin/bookings/${booking._id}/cash`).expect(200)).body;

  await blueStaff.put(`/api/bus/${bus._id}`).send(validBus).expect(404);
  await blueStaff.delete(`/api/bus/${bus._id}`).expect(404);
  await blueStaff.post('/api/trips').send({ busId: String(bus._id), routeId: String(trip._id), date: TRIP_DATE, time: '10:00', price: 1 }).expect(404);
  await blueStaff.put(`/api/trips/${trip._id}`).send({ date: TRIP_DATE, time: '10:00', price: 1 }).expect(404);
  await blueStaff.post(`/api/trips/${trip._id}/cancel`).expect(404);
  await blueStaff.get(`/api/admin/trips/${trip._id}`).expect(404);
  await blueStaff.get(`/api/admin/bookings/${booking._id}`).expect(404);
  await blueStaff.post(`/api/admin/bookings/${booking._id}/cash`).expect(404);
  await blueStaff.post(`/api/bookings/${booking._id}/cancel`).expect(404);
  await blueStaff.post('/api/admin/tickets/verify').send({ code: paid.ticketNumber }).expect(404);
  for (const list of ['buses', 'trips', 'bookings', 'payments', 'refunds', 'reviews']) {
    assert.deepEqual((await blueStaff.get(`/api/admin/${list}`).expect(200)).body, [], list);
  }
  const stats = (await blueStaff.get('/api/admin/stats').expect(200)).body;
  assert.deepEqual([stats.bookings, stats.grossRevenue, stats.users], [0, 0, undefined]);

  for (const list of ['buses', 'trips', 'bookings', 'payments']) {
    assert.equal((await redStaff.get(`/api/admin/${list}`).expect(200)).body.length, 1, list);
  }
  assert.equal((await redStaff.get('/api/admin/stats')).body.grossRevenue, 500);
});

test('trips and buses can be filtered', async () => {
  const { trip } = await addTripAs(redStaff, {}, { operator: red._id });
  const count = async (path) => (await redStaff.get(`/api/admin/${path}`).expect(200)).body.length;
  assert.equal(await count('trips?view=upcoming'), 1);
  assert.equal(await count('trips?view=past'), 0);
  assert.equal(await count(`trips?date=${TRIP_DATE}&search=${trip.from.slice(0, 4).toLowerCase()}`), 1);
  assert.equal(await count('trips?search=nowhere'), 0);
  assert.equal(await count('buses?search=.*'), 0); // not a pattern
  await redStaff.post(`/api/trips/${trip._id}/cancel`).expect(200);
  assert.equal(await count('trips?view=upcoming'), 0);
  assert.equal(await count('trips?view=cancelled'), 1);
  await redStaff.get('/api/admin/trips?view=other').expect(400);
});

test('staff cannot reach admin-only parts, or move a bus to another company', async () => {
  for (const path of ['users', 'operators', 'settings', 'audit-log', 'system']) await redStaff.get(`/api/admin/${path}`).expect(403);
  await redStaff.post('/api/routes').send({ from: 'A', to: 'B' }).expect(403);
  await redStaff.get('/api/form/contact').expect(403);
  const bus = (await redStaff.post('/api/bus').send({ ...validBus, operator: String(blue._id) }).expect(201)).body;
  assert.equal(bus.operator, String(red._id));
  await redStaff.put(`/api/bus/${bus._id}`).send({ ...validBus, operator: null }).expect(200);
  assert.ok((await Bus.findById(bus._id)).operator.equals(red._id));
});

test('suspending a company stops its staff and its sales', async () => {
  const { trip } = await addTripAs(redStaff, {}, { operator: red._id });
  const search = async () => (await request(app).get('/api/trips').query({ from: 'Mahendranagar', to: 'Kathmandu', date: TRIP_DATE })).body;
  assert.equal((await search()).length, 1);
  await admin.put(`/api/admin/operators/${red._id}`).send({ name: 'Red Bus', phone: '9800000001', status: 'suspended' }).expect(200);
  await redStaff.get('/api/admin/stats').expect(403);
  assert.equal((await search()).length, 0);
  await book(await loginAs(app), trip, [1]).expect(404);
});

test('admins manage roles, and every change is logged', async () => {
  const customer = await loginAs(app);
  const user = await User.findOne({ email: 'rider@example.com' });
  await customer.put(`/api/admin/users/${user._id}`).send({ role: 'admin', status: 'active' }).expect(403);
  await admin.put(`/api/admin/users/${user._id}`).send({ role: 'operator', status: 'active' }).expect(422);
  await admin.put(`/api/admin/users/${user._id}`).send({ role: 'operator', operator: String(red._id), status: 'active' }).expect(200);
  await customer.get('/api/bookings/mine').expect(401); // has to log in again
  const self = await User.findOne({ email: 'admin@example.com' });
  await admin.put(`/api/admin/users/${self._id}`).send({ role: 'customer', status: 'active' }).expect(409);

  const users = (await admin.get('/api/admin/users?role=operator&search=rider@').expect(200)).body;
  assert.equal(users.length, 1);
  assert.equal(users[0].password, undefined);
  assert.equal(await AuditLog.countDocuments({ entity: 'user', action: 'edit' }), 1);
  assert.equal((await admin.get('/api/admin/audit-log').expect(200)).body[0].actor.username, 'Test Rider');
});

test('seat layouts: templates, custom layouts and seats that are not sold', async () => {
  const bus = (await admin.post('/api/bus').send({ ...validBus, seats: 7, template: '2+1', disabledSeats: [7] }).expect(201)).body;
  assert.deepEqual(bus.layout.decks[0].rows, [[1, 2, null, 3], [4, 5, null, 6], [7, null, null, null]]);
  const sleeper = (await admin.post('/api/bus').send({ ...validBus, seats: 6, template: 'sleeper' }).expect(201)).body;
  assert.deepEqual(sleeper.layout.decks.map((d) => d.rows), [[[1, null, 2, 3]], [[4, null, 5, 6]]]);
  const custom = (rows) => ({ ...validBus, seats: 3, template: 'custom', decks: [{ name: 'Seats', rows }] });
  await admin.post('/api/bus').send(custom([[1, null, 2], [3, null, null]])).expect(201);
  for (const rows of [[[1, 2]], [[1, 2, 2]], [[1, 2, 4]]]) await admin.post('/api/bus').send(custom(rows)).expect(422);

  const route = (await admin.post('/api/routes').send({ from: 'A', to: 'B' }).expect(201)).body;
  const trip = (await admin.post('/api/trips').send({ busId: bus._id, routeId: route._id, date: TRIP_DATE, time: '07:00', price: 100 }).expect(201)).body;
  assert.equal(trip.availableSeats, 6);
  await book(await loginAs(app), trip, [7]).expect(409);
});

test('a bus cannot be on two trips at once, and trips can repeat', async () => {
  const { body } = await addTripAs(admin, { durationMinutes: 600 });
  const add = (changes) => admin.post('/api/trips').send({ ...body, ...changes });
  await add({ time: '12:00' }).expect(409); // still driving
  await add({ time: '02:00' }).expect(409); // would arrive after the next one leaves
  await add({ time: '18:00' }).expect(201);
  const both = await Promise.all([add({ date: `${TRIP_DATE.slice(0, 4)}-05-01`, time: '08:00' }), add({ date: `${TRIP_DATE.slice(0, 4)}-05-01`, time: '09:00' })]);
  assert.ok(both.filter((r) => r.status === 201).length <= 1);

  const repeat = { until: `${TRIP_DATE.slice(0, 8)}16`, days: [0, 1, 2, 3, 4, 5, 6] };
  const result = (await add({ repeat }).expect(201)).body;
  assert.deepEqual([result.created.length, result.skipped.length], [6, 1]);
  await add({ repeat: { until: '2099-01-01', days: [1] } }).expect(422);
});

test('the fare can change, the time only while nobody has booked', async () => {
  const { trip } = await addTripAs(admin);
  const customer = await loginAs(app);
  const edit = (changes) => admin.put(`/api/trips/${trip._id}`).send({ date: TRIP_DATE, time: '07:30', price: 700, ...changes });
  const booking = (await book(customer, trip, [1]).expect(201)).body;
  assert.equal((await edit({}).expect(200)).body.price, 700);
  await edit({ time: '09:00' }).expect(409);
  assert.equal((await Booking.findById(booking._id)).totalPrice, 500);
  await customer.post(`/api/bookings/${booking._id}/cancel`).expect(200);
  assert.equal((await edit({ time: '09:00' }).expect(200)).body.time, '09:00');
});

test('staff find bookings by reference, name or phone, and special characters are harmless', async () => {
  const { trip } = await addTripAs(admin);
  const booking = (await book(await loginAs(app), trip, [1]).expect(201)).body;
  const find = async (search) => (await admin.get('/api/admin/bookings').query({ search }).expect(200)).body.length;
  assert.deepEqual([await find(booking.reference), await find('ash'), await find('.*'), await find('(')], [1, 1, 0, 0]);
});

test('chart data fills every day and counts paid money', async () => {
  const { trip } = await addTripAs(admin);
  const booking = (await book(await loginAs(app), trip, [1, 2]).expect(201)).body;
  await admin.post(`/api/admin/bookings/${booking._id}/cash`).expect(200);
  const charts = (await admin.get('/api/admin/analytics?days=7').expect(200)).body;
  assert.equal(charts.daily.length, 7);
  assert.equal(charts.daily.at(-1).confirmed, 1);
  assert.equal(charts.monthly.at(-1).revenue, 1000);
  assert.deepEqual(charts.routes, [{ route: 'Mahendranagar to Kathmandu', bookings: 1, seats: 2 }]);
  assert.equal(charts.operators[0].revenue, 1000);
  await admin.get('/api/admin/system').expect(200);
});
