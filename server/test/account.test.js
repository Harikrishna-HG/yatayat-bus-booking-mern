const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const nodemailer = require('nodemailer');
const { createApp, startDb, stopDb, clearDb, validUser, loginAs, request, User } = require('./helpers');
const { getConfig } = require('../config/env');
const logger = require('../utils/logger');
const totp = require('../utils/totp');

let app;
const mails = [];

before(async () => {
  await startDb();
  getConfig().mail.smtpUrl = 'smtp://unused.example';
  mock.method(nodemailer, 'createTransport', () => ({ sendMail: async (mail) => mails.push(mail) }));
});
after(stopDb);
beforeEach(async () => {
  await clearDb();
  mails.length = 0;
  app = createApp();
});

const mailedCode = async () => {
  for (let i = 0; i < 100 && mails.length === 0; i += 1) await new Promise((resolve) => setTimeout(resolve, 20));
  return mails.at(-1)?.text.match(/#(\S+)/)?.[1];
};
const login = (body = {}) => request(app).post('/api/auth/login').send({ email: validUser.email, password: validUser.password, ...body });

test('password reset: one use, ends every session, and hides unknown emails', async () => {
  const agent = await loginAs(app);
  const forgot = (email) => request(app).post('/api/auth/forgot-password').send({ email }).expect(200);
  const known = await forgot(validUser.email);
  const code = await mailedCode();
  mails.length = 0;
  assert.deepEqual((await forgot('nobody@example.com')).body, known.body);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(mails.length, 0);

  const stored = await User.findOne().select('+resetTokenHash');
  assert.notEqual(stored.resetTokenHash, code);
  const reset = () => request(app).post('/api/auth/reset-password').send({ code, password: 'a-new-password' });
  const results = await Promise.all([reset(), reset()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  await agent.get('/api/bookings/mine').expect(401);
  await login().expect(401);
  await login({ password: 'a-new-password' }).expect(200);
});

test('an old reset link does not work', async () => {
  await User.create(validUser);
  await request(app).post('/api/auth/forgot-password').send({ email: validUser.email }).expect(200);
  const code = await mailedCode();
  await User.updateOne({}, { resetTokenExpires: new Date(0) });
  await request(app).post('/api/auth/reset-password').send({ code, password: 'a-new-password' }).expect(400);
});

test('signup sends a link that confirms the email address', async () => {
  await request(app).post('/api/auth/register').send(validUser).expect(201);
  const code = await mailedCode();
  await request(app).post('/api/auth/verify-email').send({ code: 'wrong' }).expect(400);
  await request(app).post('/api/auth/verify-email').send({ code }).expect(200);
  assert.equal((await login().expect(200)).body.user.emailVerified, true);
});

test('changing the password keeps this device and signs out the others', async () => {
  const here = await loginAs(app);
  const there = request.agent(app);
  await there.post('/api/auth/login').send({ email: validUser.email, password: validUser.password }).expect(200);
  const change = (currentPassword) => here.post('/api/auth/password').send({ currentPassword, newPassword: 'a-new-password' });
  await change('wrong').expect(422);
  await change(validUser.password).expect(200);
  await here.get('/api/bookings/mine').expect(200);
  await there.get('/api/bookings/mine').expect(401);
  await here.post('/api/auth/logout-all').expect(200);
  await here.get('/api/bookings/mine').expect(401);
});

test('the profile form cannot change the role or the email', async () => {
  const agent = await loginAs(app);
  const { body } = await agent.put('/api/auth/profile')
    .send({ username: 'New Name', phone: '9811111111', isAdmin: true, email: 'x@example.com', operator: '507f1f77bcf86cd799439011' }).expect(200);
  assert.deepEqual([body.user.username, body.user.role, body.user.email], ['New Name', 'customer', validUser.email]);
});

test('a suspended account is locked out at once', async () => {
  const agent = await loginAs(app);
  await User.updateOne({}, { status: 'suspended' });
  await agent.get('/api/bookings/mine').expect(401);
  await login().expect(403);
  await login({ password: 'wrong' }).expect(401);
});

test('two-step codes follow RFC 6238', () => {
  // The SHA-1 test values of the standard, for the secret "12345678901234567890".
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // gitleaks:allow
  for (const [seconds, code] of [[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [20000000000, '353130']]) {
    assert.equal(totp.codeAt(secret, Math.floor(seconds / 30)), code);
  }
});

test('two-step login needs a fresh code every time', async () => {
  const agent = await loginAs(app);
  await agent.post('/api/auth/mfa/start').send({ password: 'wrong' }).expect(422);
  const { secret } = (await agent.post('/api/auth/mfa/start').send({ password: validUser.password }).expect(200)).body;
  assert.ok(!(await User.findOne().select('+mfaSecret')).mfaSecret.includes(secret));
  await login().expect(200); // not on until a code was entered

  const code = (offset) => totp.codeAt(secret, totp.currentStep() + offset);
  await agent.post('/api/auth/mfa').send({ enabled: true, code: code(-1) }).expect(200);
  assert.equal((await login().expect(401)).body.extraDetails, 'MFA_REQUIRED');
  await login({ code: code(-1) }).expect(401); // already used
  const both = await Promise.all([login({ code: code(0) }), login({ code: code(0) })]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 401]);
  await agent.post('/api/auth/mfa').send({ enabled: false, code: code(1) }).expect(200);
  await login().expect(200);
});

test('logs never contain secrets', () => {
  const safe = JSON.stringify(logger.redact({ password: 'p4ss', user: { resetToken: 't0k', cookie: 'c00k' }, list: [{ jwtSecret: 's3c' }], ok: 1 }));
  assert.ok(!/p4ss|t0k|c00k|s3c/.test(safe));
  assert.match(safe, /"ok":1/);
});
