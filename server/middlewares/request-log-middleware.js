const crypto = require('crypto');
const logger = require('../utils/logger');

const SAFE_ID = /^[\w-]{8,64}$/;

// Gives every request an id, so one problem can be followed through the logs.
// The query string is left out, because it can hold personal details.
const requestLog = (req, res, next) => {
  const given = req.get('X-Request-Id');
  req.id = given && SAFE_ID.test(given) ? given : crypto.randomUUID();
  res.set('X-Request-Id', req.id);

  if (process.env.NODE_ENV === 'test') return next();
  const path = req.path;
  const started = process.hrtime.bigint();
  res.on('finish', () => {
    logger.info('request', {
      requestId: req.id,
      method: req.method,
      path,
      status: res.statusCode,
      ms: Math.round(Number(process.hrtime.bigint() - started) / 1e6),
      user: req.user?.id,
    });
  });
  next();
};

module.exports = requestLog;
