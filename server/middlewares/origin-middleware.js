const HttpError = require('../utils/http-error');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// CSRF protection for cookie sessions: browsers always send Origin on cross-site writes.
const checkOrigin = (allowedOrigins) => (req, res, next) => {
  const origin = req.get('Origin');
  if (SAFE_METHODS.has(req.method) || !origin || allowedOrigins.includes(origin)) return next();
  next(new HttpError(403, 'Request origin is not allowed'));
};

module.exports = checkOrigin;
