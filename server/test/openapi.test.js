const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createApp, request } = require('./helpers');

// Lists every route Express really serves, for example "post /bookings/{id}/pay".
const servedRoutes = (router, prefix = '') =>
  router.stack.flatMap((layer) => {
    if (layer.route) {
      // Limiters are added to the same paths, so only the last handler of a route counts.
      return Object.keys(layer.route.methods).map((method) => ({ method, path: prefix + layer.route.path, layer }));
    }
    if (layer.name !== 'router') return [];
    const mount = layer.regexp.source.match(/^\^\\\/([\w-]+)/)?.[1];
    return servedRoutes(layer.handle, `${prefix}/${mount}`);
  });

test('the API description lists exactly the routes that exist', () => {
  const router = require('../router')(new Proxy({}, { get: () => (req, res, next) => next() }));
  const served = servedRoutes(router)
    .filter(({ path }) => typeof path === 'string')
    .map(({ method, path }) => `${method} ${path.replace(/\/$/, '').replace(/:(\w+)/g, '{$1}')}`);
  const described = Object.entries(require('../docs/openapi')().paths)
    .flatMap(([path, methods]) => Object.keys(methods).map((method) => `${method} ${path}`));
  const unique = (list) => [...new Set(list)].sort();
  // The limiter layers use arrays, which become "a,b" strings. They are covered by the real routes.
  assert.deepEqual(unique(served.filter((route) => !route.includes(','))), unique(described));
});

test('the same API answers at /api and /api/v1', async () => {
  const app = createApp();
  const res = await request(app).get('/api/v1/openapi.json').expect(200);
  assert.equal(res.body.openapi, '3.1.0');
  assert.ok(res.body.paths['/bookings'].post.requestBody.content['application/json'].schema.properties.seats);
  await request(app).get('/api/openapi.json').expect(200);
  await request(app).get('/api/v1/auth/me').expect(200);
  await request(app).get('/api/v1/bookings/mine').expect(401);
});

test('every answer carries a request id, and a bad one is replaced', async () => {
  const app = createApp();
  assert.equal((await request(app).get('/api/auth/me').set('X-Request-Id', 'abcd-1234')).headers['x-request-id'], 'abcd-1234');
  assert.match((await request(app).get('/api/auth/me').set('X-Request-Id', 'bad id!')).headers['x-request-id'], /^[\w-]{36}$/);
  await request(app).get('/api/health/live').expect(200);
  await request(app).get('/api/health/ready').expect(503); // no database in this file
});
