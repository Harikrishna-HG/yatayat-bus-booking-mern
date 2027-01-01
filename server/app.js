const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { getConfig } = require('./config/env');
const createRouter = require('./router');
const checkOrigin = require('./middlewares/origin-middleware');
const createLimiters = require('./middlewares/rate-limit-middleware');
const requestLog = require('./middlewares/request-log-middleware');
const errorMiddleware = require('./middlewares/error-middleware');
const HttpError = require('./utils/http-error');
const { isDbReady } = require('./utils/db');

const createApp = () => {
  const { allowedOrigins, trustProxy } = getConfig();
  const app = express();

  app.set('trust proxy', trustProxy);
  app.use(helmet());

  // Before the logs and limiters, so health checks are never throttled and do not fill the logs.
  // "live" means the process answers. "ready" (and the older /api/health) also needs the database.
  app.get('/api/health/live', (req, res) => res.json({ status: 'ok' }));
  app.get(['/api/health', '/api/health/ready'], (req, res) => {
    const ready = isDbReady();
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
  });

  app.use(requestLog);
  app.use(
    cors({
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
      exposedHeaders: ['X-Total-Count', 'X-Request-Id', 'Content-Disposition'],
    }),
  );
  app.use(checkOrigin(allowedOrigins));
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  // The same API at both addresses. New clients should use /api/v1.
  const router = createRouter(createLimiters());
  app.use('/api/v1', router);
  app.use('/api', router);

  app.use((req, res, next) => next(new HttpError(404, 'Not Found')));
  app.use(errorMiddleware);

  return app;
};

module.exports = createApp;
