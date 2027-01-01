const express = require('express');
const { getPublicSettings } = require('../controller/admin-controller');
const asyncHandler = require('../utils/async-handler');
const buildOpenApi = require('../docs/openapi');

const createRouter = (limiters) => {
  const router = express.Router();

  router.use(limiters.api);
  router.post('/auth/login', limiters.login, limiters.loginAccount);
  router.post(['/auth/register', '/auth/forgot-password', '/auth/reset-password'], limiters.register);
  router.post(['/auth/password', '/auth/mfa', '/auth/mfa/start', '/auth/verify-email', '/auth/verify-email/send'], limiters.account);
  router.post('/form/contact', limiters.contact);
  router.post(['/bookings', '/bookings/:id/pay'], limiters.booking);

  router.get('/openapi.json', (req, res) => res.json(buildOpenApi()));
  router.get('/settings', asyncHandler(getPublicSettings));
  router.use('/auth', require('./auth-router'));
  router.use('/form', require('./contact-router'));
  router.use('/bus', require('./bus-router'));
  router.use('/routes', require('./route-router'));
  router.use('/trips', require('./trip-router'));
  router.use('/bookings', require('./booking-router'));
  router.use('/payments', require('./payment-router'));
  router.use('/admin', require('./admin-router'));
  return router;
};

module.exports = createRouter;
