const logger = require('../utils/logger');

// Express recognises error middleware by its four arguments.
// eslint-disable-next-line no-unused-vars
const errorMiddleware = (err, req, res, next) => {
  const status = err.status >= 400 && err.status < 600 ? err.status : 500;

  // Messages written for the client are safe to send, whatever the status.
  if (status >= 500 && !err.expose) {
    // Log the route and stack only. Request bodies can contain passwords.
    logger.error('request failed', { requestId: req.id, method: req.method, path: req.path, error: err });
    return res.status(status).json({ message: 'Internal Server Error', requestId: req.id });
  }

  const message = err.expose ? err.message : 'Bad Request';
  return res.status(status).json({ message, ...(err.extraDetails && { extraDetails: err.extraDetails }) });
};

module.exports = errorMiddleware;
