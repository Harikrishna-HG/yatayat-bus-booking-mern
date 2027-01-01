const { rateLimit } = require('express-rate-limit');

const MINUTE = 60 * 1000;

const limiter = (options) =>
  rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many requests. Please try again later.' },
    ...options,
  });

// Counters are kept in memory, so they are per process. Use a shared store if you run several.
const createLimiters = () => ({
  api: limiter({ windowMs: 15 * MINUTE, limit: 300 }),
  // Only failed logins count, so normal use is never blocked.
  login: limiter({ windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true }),
  register: limiter({ windowMs: 60 * MINUTE, limit: 10 }),
  booking: limiter({ windowMs: 15 * MINUTE, limit: 30 }),
  contact: limiter({ windowMs: 15 * MINUTE, limit: 5 }),
});

module.exports = createLimiters;
