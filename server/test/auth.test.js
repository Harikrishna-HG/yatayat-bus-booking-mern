const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { createApp, startDb, stopDb, clearDb, validUser, validBus, loginAs, request, User } = require('./helpers');
const { COOKIE_NAME, signToken } = require('../utils/session');

const SECRET = process.env.JWT_SECRET_KEY;
let app;

before(startDb);
after(stopDb);
beforeEach(async () => {
  await clearDb();
  app = createApp();
});

const login = (body) => request(app).post('/api/auth/login').send(body);
const addBusWith = (token) =>
  request(app).post('/api/bus').set('Cookie', `${COOKIE_NAME}=${token}`).send(validBus);

test('registers a user with a hashed password', async () => {
  const res = await request(app).post('/api/auth/register').send(validUser).expect(201);
  const saved = await User.findById(res.body.userId).select('+password');
  assert.ok(await bcrypt.compare(validUser.password, saved.password));
  assert.ok(!JSON.stringify(res.body).includes('password'));
});

test('signup cannot set isAdmin', async () => {
  const res = await request(app).post('/api/auth/register').send({ ...validUser, isAdmin: true }).expect(201);
  assert.equal((await User.findById(res.body.userId)).isAdmin, false);
});

test('rejects a duplicate email, ignoring case', async () => {
  await request(app).post('/api/auth/register').send(validUser).expect(201);
  await request(app).post('/api/auth/register').send({ ...validUser, email: 'RIDER@example.com' }).expect(409);
});

test('simultaneous signups create only one account', async () => {
  const results = await Promise.all(
    Array.from({ length: 5 }, () => request(app).post('/api/auth/register').send(validUser)),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);
  assert.equal(await User.countDocuments(), 1);
});

test('rejects invalid signup input', async () => {
  for (const change of [{ email: 'nope' }, { password: 'short' }, { phone: '12' }, { username: '' }]) {
    await request(app).post('/api/auth/register').send({ ...validUser, ...change }).expect(422);
  }
});

test('logs in with an HttpOnly cookie and keeps the token out of the body', async () => {
  await User.create(validUser);
  const res = await login({ email: validUser.email, password: validUser.password }).expect(200);
  const cookie = res.headers['set-cookie'][0];
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.ok(!('token' in res.body) && !JSON.stringify(res.body).includes('password'));
});

test('an account created by the old code can still log in', async () => {
  // Written straight to the collection: short password, mixed-case email, hash made by bcrypt.
  await User.collection.insertOne({
    username: 'Old', email: 'Old@Example.com', phone: '9800000001', isAdmin: false,
    password: await bcrypt.hash('abcd', 10),
  });
  await login({ email: 'Old@Example.com', password: 'abcd' }).expect(200);
  await login({ email: 'old@example.com', password: 'abcd' }).expect(200);
});

test('wrong password and unknown email look the same', async () => {
  await User.create(validUser);
  const wrong = await login({ email: validUser.email, password: 'wrong-password' }).expect(401);
  const unknown = await login({ email: 'nobody@example.com', password: 'wrong-password' }).expect(401);
  assert.deepEqual(wrong.body, unknown.body);
});

test('rejects NoSQL operators in login', async () => {
  await User.create(validUser);
  await login({ email: { $gt: '' }, password: validUser.password }).expect(422);
  await login({ email: validUser.email, password: { $ne: null } }).expect(422);
});

test('saving a user without changing the password keeps it valid', async () => {
  const user = await User.create(validUser);
  const loaded = await User.findById(user._id);
  loaded.isAdmin = true;
  await loaded.save();
  await login({ email: validUser.email, password: validUser.password }).expect(200);
});

test('me returns the user, and null after logout', async () => {
  const agent = await loginAs(app);
  assert.equal((await agent.get('/api/auth/me').expect(200)).body.user.email, validUser.email);
  await agent.post('/api/auth/logout').expect(200);
  assert.equal((await agent.get('/api/auth/me').expect(200)).body.user, null);
});

test('rejects expired, forged and unsigned tokens', async () => {
  const admin = await User.create({ ...validUser, isAdmin: true });
  const payload = { userId: admin._id.toString(), isAdmin: true };
  await addBusWith(jwt.sign(payload, SECRET, { expiresIn: -10 })).expect(401);
  await addBusWith(jwt.sign(payload, 'another-secret', { expiresIn: '1h' })).expect(401);
  await addBusWith(jwt.sign(payload, '', { algorithm: 'none' })).expect(401);
  await addBusWith(jwt.sign({ userId: { $gt: '' } }, SECRET)).expect(401);
  await addBusWith(signToken(admin._id)).expect(201);
});

test('an isAdmin claim in the token is ignored', async () => {
  const user = await User.create(validUser);
  await addBusWith(jwt.sign({ userId: user._id.toString(), isAdmin: true }, SECRET)).expect(403);
});

test('blocks repeated failed logins', async () => {
  for (let i = 0; i < 10; i += 1) await login({ email: 'a@example.com', password: 'bad' }).expect(401);
  await login({ email: 'a@example.com', password: 'bad' }).expect(429);
});
