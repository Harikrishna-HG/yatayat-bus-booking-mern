const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { createApp, startDb, stopDb, clearDb, validBus, loginAs, request, User } = require('./helpers');
const Bus = require('../models/bus-model');
const Contact = require('../models/contact-model');

const message = { username: 'Visitor', email: 'visitor@example.com', message: 'Hello' };
let app;

before(startDb);
after(stopDb);
beforeEach(async () => {
  await clearDb();
  app = createApp();
});

test('only admins can add buses', async () => {
  await request(app).post('/api/bus').send(validBus).expect(401);
  const customer = await loginAs(app);
  await customer.post('/api/bus').send(validBus).expect(403);
  assert.equal(await Bus.countDocuments(), 0);

  const admin = await loginAs(app, { email: 'admin@example.com', isAdmin: true });
  const res = await admin.post('/api/bus').send(validBus).expect(201);
  assert.equal(res.body.price, 500);
});

test('a removed admin loses access at once', async () => {
  const admin = await loginAs(app, { isAdmin: true });
  await User.updateOne({ email: 'rider@example.com' }, { isAdmin: false });
  await admin.post('/api/bus').send(validBus).expect(403);
});

test('rejects invalid buses and ignores unknown fields', async () => {
  const admin = await loginAs(app, { isAdmin: true });
  for (const change of [{ price: '' }, { price: -1 }, { seats: 1.5 }, { contact: 'abc' }, { busnumber: { $gt: '' } }]) {
    await admin.post('/api/bus').send({ ...validBus, ...change }).expect(422);
  }
  const _id = '507f1f77bcf86cd799439011';
  const res = await admin.post('/api/bus').send({ ...validBus, _id }).expect(201);
  assert.notEqual(res.body._id, _id);
});

test('lists buses publicly as an array, in pages', async () => {
  await Bus.create([1, 2, 3].map((n) => ({ ...validBus, busnumber: `BUS ${n}` })));
  const all = await request(app).get('/api/bus').expect(200);
  assert.equal(all.body.length, 3);
  assert.equal(all.headers['x-total-count'], '3');
  const second = await request(app).get('/api/bus?page=2&limit=2').expect(200);
  assert.deepEqual(second.body.map((bus) => bus.busnumber), ['BUS 3']);
  await request(app).get('/api/bus?limit=100000').expect(400);
});

test('admins can edit and delete a bus, others cannot', async () => {
  const bus = await Bus.create(validBus);
  const url = `/api/bus/${bus._id}`;
  const changed = { ...validBus, price: '750' };

  await request(app).put(url).send(changed).expect(401);
  await request(app).delete(url).expect(401);
  const customer = await loginAs(app);
  await customer.put(url).send(changed).expect(403);
  await customer.delete(url).expect(403);
  assert.equal((await Bus.findById(bus._id)).price, 500);

  const admin = await loginAs(app, { email: 'admin@example.com', isAdmin: true });
  await admin.put(url).send({ ...changed, seats: -1 }).expect(422);
  assert.equal((await admin.put(url).send(changed).expect(200)).body.price, 750);
  await admin.delete(url).expect(200);
  assert.equal(await Bus.countDocuments(), 0);
});

test('editing or deleting an unknown bus is a 404', async () => {
  const admin = await loginAs(app, { isAdmin: true });
  for (const id of ['507f1f77bcf86cd799439011', 'not-an-id']) {
    await admin.put(`/api/bus/${id}`).send(validBus).expect(404);
    await admin.delete(`/api/bus/${id}`).expect(404);
  }
});

test('only admins can read contact messages, newest first', async () => {
  for (const text of ['first', 'second', 'third']) await Contact.create({ ...message, message: text });
  await request(app).get('/api/form/contact').expect(401);
  await (await loginAs(app)).get('/api/form/contact').expect(403);

  const admin = await loginAs(app, { email: 'admin@example.com', isAdmin: true });
  const res = await admin.get('/api/form/contact?limit=2').expect(200);
  assert.deepEqual(res.body.map((contact) => contact.message), ['third', 'second']);
  assert.equal(res.headers['x-total-count'], '3');
  assert.ok(Math.abs(Date.now() - new Date(res.body[0].createdAt)) < 60_000);
});

test('only admins can read the dashboard totals', async () => {
  await request(app).get('/api/admin/stats').expect(401);
  await (await loginAs(app)).get('/api/admin/stats').expect(403);

  await Bus.create(validBus);
  await Contact.create([message, message]);
  const admin = await loginAs(app, { email: 'admin@example.com', isAdmin: true });
  const res = await admin.get('/api/admin/stats').expect(200);
  const { bookings, passengers, routes, buses, contacts, users } = res.body;
  assert.deepEqual([bookings, passengers, routes, buses, contacts, users], [0, 0, 0, 1, 2, 2]);
});

test('browsers on the admin site may send PUT and DELETE', async () => {
  const res = await request(app).options('/api/bus/1').set('Origin', 'http://localhost:5174')
    .set('Access-Control-Request-Method', 'DELETE').expect(204);
  assert.match(res.headers['access-control-allow-methods'], /PUT,DELETE/);
});

test('stores a contact message and rejects bad ones', async () => {
  await request(app).post('/api/form/contact').send(message).expect(200);
  await request(app).post('/api/form/contact').send([message, message]).expect(422);
  await request(app).post('/api/form/contact').send({ ...message, message: 'x'.repeat(2001) }).expect(422);
  assert.equal(await Contact.countDocuments(), 1);
});

test('limits contact form submissions', async () => {
  for (let i = 0; i < 5; i += 1) await request(app).post('/api/form/contact').send(message).expect(200);
  await request(app).post('/api/form/contact').send(message).expect(429);
});

test('database failures return a plain 500', async () => {
  const log = mock.method(console, 'error', () => {});
  const find = mock.method(Bus, 'find', () => { throw new Error('secret internal detail'); });
  const res = await request(app).get('/api/bus').expect(500);
  assert.equal(res.body.message, 'Internal Server Error');
  assert.deepEqual(Object.keys(res.body).sort(), ['message', 'requestId']);
  find.mock.restore();
  log.mock.restore();
});

test('rejects oversized and malformed JSON without a stack trace', async () => {
  await request(app).post('/api/form/contact').send({ ...message, message: 'x'.repeat(20000) }).expect(413);
  const res = await request(app)
    .post('/api/form/contact').set('Content-Type', 'application/json').send('{"broken').expect(400);
  assert.ok(!res.text.includes('node_modules'));
});

test('allows only the two frontends across origins', async () => {
  const good = await request(app).get('/api/bus').set('Origin', 'http://localhost:5174').expect(200);
  assert.equal(good.headers['access-control-allow-origin'], 'http://localhost:5174');
  const bad = await request(app).get('/api/bus').set('Origin', 'https://evil.example').expect(200);
  assert.equal(bad.headers['access-control-allow-origin'], undefined);

  const admin = await loginAs(app, { isAdmin: true });
  await admin.post('/api/bus').set('Origin', 'https://evil.example').send(validBus).expect(403);
});

test('sends security headers, a health check and JSON 404s', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  await request(app).get('/api/nope').expect(404).expect('Content-Type', /json/);
});
