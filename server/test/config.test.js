const test = require('node:test');
const assert = require('node:assert/strict');
const { loadConfig } = require('../config/env');
const { safeDbMessage } = require('../utils/db');

const production = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/x',
  JWT_SECRET_KEY: 'a'.repeat(32),
  CLIENT_URL: 'https://example.com/',
  ADMIN_URL: 'https://admin.example.com',
};

test('accepts a complete production configuration', () => {
  const config = loadConfig(production);
  assert.equal(config.isProduction, true);
  assert.deepEqual(config.allowedOrigins, ['https://example.com', 'https://admin.example.com']);
});

for (const key of ['MONGODB_URI', 'JWT_SECRET_KEY', 'CLIENT_URL', 'ADMIN_URL']) {
  test(`refuses production without ${key}`, () => {
    assert.throws(() => loadConfig({ ...production, [key]: '' }), new RegExp(key));
  });
}

test('is strict when NODE_ENV is not set', () => {
  assert.throws(() => loadConfig({ ...production, NODE_ENV: undefined, CLIENT_URL: undefined }), /CLIENT_URL/);
});

test('refuses a short secret in production without printing it', () => {
  assert.throws(
    () => loadConfig({ ...production, JWT_SECRET_KEY: 'short-secret' }),
    (error) => /32 characters/.test(error.message) && !error.message.includes('short-secret'),
  );
});

test('never mixes real sales with test payments', () => {
  // A live site in sandbox mode would hand out tickets for play money, so the mode must be a decision.
  assert.throws(() => loadConfig({ ...production, KHALTI_SECRET_KEY: 'key' }), /PAYMENT_MODE/);
  assert.equal(loadConfig({ ...production, KHALTI_SECRET_KEY: 'key', PAYMENT_MODE: 'production' }).payments.mode, 'production');
  // The stand-in gateway of the tests says "paid" to anyone.
  assert.throws(() => loadConfig({ ...production, PAYMENT_TEST_URL: 'http://localhost:1' }), /PAYMENT_TEST_URL/);
  assert.doesNotThrow(() => loadConfig(production)); // selling for cash only needs no gateway
});

test('hides credentials in database errors', () => {
  const message = safeDbMessage(new Error('cannot reach mongodb://bob:hunter2@host/db'));
  assert.ok(!message.includes('hunter2') && !message.includes('bob'));
});
