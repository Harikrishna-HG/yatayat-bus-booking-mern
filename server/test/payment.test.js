const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { createApp, startDb, stopDb, clearDb, loginAs, useGateway, addTripAs, book, request } = require('./helpers');
const { startGateway } = require('./gateway-stub');
const { sweep } = require('../jobs/sweeper');
const Booking = require('../models/booking-model');
const Payment = require('../models/payment-model');
const Refund = require('../models/refund-model');
const Trip = require('../models/trip-model');
const { sign } = require('../services/payments/esewa');

let app;
let admin;
let customer;
let trip;
let gateway;

before(async () => {
  await startDb();
  gateway = await startGateway();
  useGateway(gateway.url);
  for (const level of ['warn', 'error']) mock.method(console, level, () => {});
});
after(async () => {
  await gateway.close();
  await stopDb();
});
beforeEach(async () => {
  await clearDb();
  gateway.state.down = false;
  app = createApp();
  admin = await loginAs(app, { email: 'admin@example.com', isAdmin: true });
  customer = await loginAs(app);
  ({ trip } = await addTripAs(admin));
});

const hold = async (seats = [1], agent = customer) => (await book(agent, trip, seats).expect(201)).body;
const pay = (booking, provider = 'esewa') => customer.post(`/api/bookings/${booking._id}/pay`).send({ provider });
const verify = (transactionId, agent = customer) => agent.post('/api/payments/verify').send({ transactionId });
const reload = (booking) => Booking.findById(booking._id);
// What the gateway calls this payment: our id at eSewa, its own pidx at Khalti.
const gatewayId = async (transactionId) => {
  const payment = await Payment.findOne({ transactionId });
  return payment.provider === 'khalti' ? payment.providerRef : transactionId;
};
const runOut = async (booking) => {
  const past = new Date(Date.now() - 1000);
  await Booking.updateOne({ _id: booking._id }, { heldUntil: past });
  await Trip.updateOne(
    { _id: trip._id },
    { $set: { 'reservations.$[mine].heldUntil': past } },
    { arrayFilters: [{ 'mine.booking': new mongoose.Types.ObjectId(String(booking._id)) }] },
  );
};
const checkNow = () => Payment.updateMany({}, { nextCheckAt: new Date(0) });

test('eSewa signature matches the HMAC-SHA256 of the documented message', () => {
  const crypto = require('node:crypto');
  const fields = { total_amount: '110', transaction_uuid: '241028', product_code: 'EPAYTEST' };
  const expected = crypto.createHmac('sha256', 'key').update('total_amount=110,transaction_uuid=241028,product_code=EPAYTEST').digest('base64');
  assert.equal(sign(fields, 'key'), expected);
});

for (const [provider, success] of [['esewa', 'COMPLETE'], ['khalti', 'Completed']]) {
  const amount = provider === 'khalti' ? 100_000 : 1000;

  test(`${provider}: only the gateway's own answer confirms a booking`, async () => {
    const booking = await hold([1, 2]);
    const { body } = await pay(booking, provider).expect(200);
    assert.equal(body.booking.status, 'payment_pending');
    assert.ok(!JSON.stringify(body).includes('test-key'));
    if (provider === 'esewa') assert.equal(body.checkout.fields.total_amount, '1000');

    // The browser claims success. The gateway does not agree yet.
    await customer.post('/api/payments/verify').send({ transactionId: body.transactionId, status: success, amount: 1000 }).expect(200);
    assert.equal((await reload(booking)).status, 'payment_pending');

    gateway.set(await gatewayId(body.transactionId), success, amount);
    const done = (await verify(body.transactionId).expect(200)).body;
    assert.equal(done.booking.status, 'confirmed');
    assert.equal(done.payment.status, 'success');
    assert.match(done.booking.ticketNumber, /^TK-/);
  });

  test(`${provider}: a wrong amount never confirms and asks for a review`, async () => {
    const booking = await hold();
    const { body } = await pay(booking, provider).expect(200);
    gateway.set(await gatewayId(body.transactionId), success, 1);
    const done = (await verify(body.transactionId).expect(200)).body;
    assert.equal(done.booking.status, 'payment_pending');
    assert.equal(done.payment.needsReview, true);
  });
}

test('20 callbacks at once confirm once and make one ticket', async () => {
  const booking = await hold();
  const { transactionId } = (await pay(booking)).body;
  gateway.set(transactionId, 'COMPLETE', 500);
  const answers = await Promise.all([...Array.from({ length: 20 }, () => verify(transactionId)), sweep()]);
  assert.ok(answers.slice(0, 20).every((r) => r.status === 200 && r.body.booking.status === 'confirmed'));
  assert.equal(new Set(answers.slice(0, 20).map((r) => r.body.booking.ticketNumber)).size, 1);
  assert.equal(await Refund.countDocuments(), 0);
  assert.equal((await Trip.findById(trip._id)).reservations.length, 1);
});

test('a payment the customer never came back from is found by the sweeper', async () => {
  const booking = await hold();
  const { transactionId } = (await pay(booking)).body;
  gateway.set(transactionId, 'COMPLETE', 500);
  await checkNow();
  await sweep();
  assert.equal((await reload(booking)).status, 'confirmed');
});

test('a payment in the last second wins over the expiry', async () => {
  const booking = await hold();
  const { transactionId } = (await pay(booking)).body;
  gateway.set(transactionId, 'COMPLETE', 500);
  await runOut(booking);
  await Promise.all([sweep(), verify(transactionId), sweep()]);
  assert.equal((await reload(booking)).status, 'confirmed');
  const { reservations } = await Trip.findById(trip._id);
  assert.deepEqual(reservations.map((r) => [r.seat, r.heldUntil]), [[1, null]]);
});

test('paying after the seat was sold to someone else opens a refund instead', async () => {
  const booking = await hold();
  const { transactionId } = (await pay(booking)).body;
  await runOut(booking);
  await sweep();
  assert.equal((await reload(booking)).status, 'expired');
  const other = await hold([1], await loginAs(app, { email: 'other@example.com' }));

  gateway.set(transactionId, 'COMPLETE', 500);
  await Promise.all([verify(transactionId), verify(transactionId)]);
  assert.equal((await reload(booking)).status, 'expired');
  assert.deepEqual((await Refund.find()).map((r) => r.amount), [500]);
  const { reservations } = await Trip.findById(trip._id);
  assert.deepEqual(reservations.map((r) => String(r.booking)), [other._id]);
});

test('paying late still works while the seat is free', async () => {
  const booking = await hold();
  const { transactionId } = (await pay(booking)).body;
  await runOut(booking);
  await sweep();
  gateway.set(transactionId, 'COMPLETE', 500);
  assert.equal((await verify(transactionId)).body.booking.status, 'confirmed');
  assert.equal(await Refund.countDocuments(), 0);
});

test('paying twice keeps one payment and refunds the other', async () => {
  const booking = await hold();
  const first = (await pay(booking)).body.transactionId;
  const second = (await pay(booking, 'khalti')).body.transactionId;
  gateway.set(first, 'COMPLETE', 500);
  gateway.set(await gatewayId(second), 'Completed', 50_000);
  await Promise.all([verify(first), verify(second)]);
  assert.equal((await reload(booking)).status, 'confirmed');
  assert.equal(await Refund.countDocuments(), 1);
  assert.equal(await Payment.countDocuments({ status: 'success', applied: true }), 2);
});

test('someone whose payment went through is not asked to pay again', async () => {
  const booking = await hold();
  const { transactionId } = (await pay(booking)).body;
  gateway.set(transactionId, 'COMPLETE', 500);
  const again = (await pay(booking, 'khalti').expect(200)).body;
  assert.equal(again.alreadyPaid, true);
  assert.equal(await Payment.countDocuments(), 1);
});

test('cancelling while the payment goes through ends in a refund, never a lost payment', async () => {
  for (const seat of [1, 2, 3]) {
    const booking = await hold([seat]);
    const { transactionId } = (await pay(booking)).body;
    gateway.set(transactionId, 'COMPLETE', 500);
    await Promise.all([customer.post(`/api/bookings/${booking._id}/cancel`), verify(transactionId)]);
    await sweep();
    assert.equal((await reload(booking)).status, 'cancelled');
    assert.equal(await Refund.countDocuments({ booking: booking._id, amount: 500 }), 1);
  }
  assert.equal((await Trip.findById(trip._id)).reservations.length, 0);
});

test('a failed payment can be tried again, without extra time', async () => {
  const booking = await hold();
  const { transactionId, booking: started } = (await pay(booking)).body;
  gateway.set(transactionId, 'CANCELED');
  assert.equal((await verify(transactionId)).body.payment.status, 'cancelled');
  const retry = (await pay(booking).expect(200)).body;
  assert.equal(retry.booking.heldUntil, started.heldUntil);
  await verify(retry.transactionId);
  gateway.set(retry.transactionId, 'CANCELED');
  await runOut(booking);
  await sweep();
  assert.equal((await reload(booking)).status, 'failed');
});

test('when the gateway is down nothing is confirmed and nothing is lost', async () => {
  const booking = await hold();
  const { transactionId } = (await pay(booking)).body;
  gateway.state.down = true;
  assert.equal((await verify(transactionId).expect(200)).body.booking.status, 'payment_pending');
  await pay(await hold([2]), 'khalti').expect(502);
  await runOut(booking);
  await sweep();
  gateway.state.down = false;
  gateway.set(transactionId, 'COMPLETE', 500);
  await checkNow();
  await sweep();
  assert.equal((await reload(booking)).status, 'confirmed');
});

test('payments belong to their owner', async () => {
  const booking = await hold();
  const { transactionId } = (await pay(booking)).body;
  const other = await loginAs(app, { email: 'other@example.com' });
  await verify(transactionId, other).expect(404);
  await verify(transactionId, request(app)).expect(401);
  await other.post(`/api/bookings/${booking._id}/pay`).send({ provider: 'esewa' }).expect(404);
  await customer.get('/api/admin/payments').expect(403);
  await customer.post(`/api/bookings/${booking._id}/pay`).send({ provider: 'cash' }).expect(422);
});

test('methods that are switched off cannot be used', async () => {
  assert.deepEqual((await request(app).get('/api/payments/methods')).body.map((m) => m.id), ['esewa', 'khalti']);
  const { _id, __v, ...settings } = (await admin.get('/api/admin/settings').expect(200)).body;
  await admin.put('/api/admin/settings').send({ ...settings, esewaEnabled: false }).expect(200);
  assert.deepEqual((await request(app).get('/api/payments/methods')).body.map((m) => m.id), ['khalti']);
  await pay(await hold()).expect(409);
});

test('refunds are completed once, by an admin, with a reference', async () => {
  const booking = await hold();
  await admin.post(`/api/admin/bookings/${booking._id}/cash`).expect(200);
  await admin.post(`/api/admin/bookings/${booking._id}/cash`).expect(409);
  await customer.post(`/api/bookings/${booking._id}/cancel`).expect(200);
  const [refund] = (await admin.get('/api/admin/refunds?status=requested').expect(200)).body;
  await customer.post(`/api/admin/refunds/${refund._id}`).send({ status: 'completed', reference: 'X' }).expect(403);
  await admin.post(`/api/admin/refunds/${refund._id}`).send({ status: 'completed' }).expect(422);
  const results = await Promise.all([1, 2, 3].map(() => admin.post(`/api/admin/refunds/${refund._id}`).send({ status: 'completed', reference: 'R-1' })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
  const stats = (await admin.get('/api/admin/stats')).body;
  assert.deepEqual([stats.grossRevenue, stats.refunds, stats.netRevenue], [500, 500, 0]);
  assert.equal((await customer.get(`/api/bookings/${booking._id}`)).body.refund.status, 'completed');
});
