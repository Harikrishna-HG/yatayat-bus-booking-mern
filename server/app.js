const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { getConfig } = require('./config/env');
const authRoute = require('./router/auth-router');
const contactRoute = require('./router/contact-router');
const busRoute = require('./router/bus-router');
const adminRoute = require('./router/admin-router');
const routeRoute = require('./router/route-router');
const tripRoute = require('./router/trip-router');
const bookingRoute = require('./router/booking-router');
const checkOrigin = require('./middlewares/origin-middleware');
const createLimiters = require('./middlewares/rate-limit-middleware');
const errorMiddleware = require('./middlewares/error-middleware');
const HttpError = require('./utils/http-error');
const { isDbReady } = require('./utils/db');

const createApp = () => {
  const { allowedOrigins, trustProxy } = getConfig();
  const limiters = createLimiters();
  const app = express();

  app.set('trust proxy', trustProxy);
  app.use(helmet());

  // Before the limiters, so health checks are never throttled.
  app.get('/api/health', (req, res) => {
    const ready = isDbReady();
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
  });

  app.use(
    cors({
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
      exposedHeaders: ['X-Total-Count'],
    }),
  );
  app.use('/api', limiters.api);
  app.post('/api/auth/login', limiters.login);
  app.post('/api/auth/register', limiters.register);
  app.post('/api/form/contact', limiters.contact);
  app.post('/api/bookings', limiters.booking);

  app.use(checkOrigin(allowedOrigins));
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  app.use('/api/auth', authRoute);
  app.use('/api/form', contactRoute);
  app.use('/api/bus', busRoute);
  app.use('/api/routes', routeRoute);
  app.use('/api/trips', tripRoute);
  app.use('/api/bookings', bookingRoute);
  app.use('/api/admin', adminRoute);

  app.use((req, res, next) => next(new HttpError(404, 'Not Found')));
  app.use(errorMiddleware);

  return app;
};

module.exports = createApp;
