// Express recognises error middleware by its four arguments.
// eslint-disable-next-line no-unused-vars
const errorMiddleware = (err, req, res, next) => {
  const status = err.status >= 400 && err.status < 600 ? err.status : 500;

  if (status >= 500) {
    // Log the route and stack only. Request bodies can contain passwords.
    console.error(`${req.method} ${req.path} failed:`, err.stack || err);
    return res.status(status).json({ message: 'Internal Server Error' });
  }

  const message = err.expose ? err.message : 'Bad Request';
  return res.status(status).json({ message, ...(err.extraDetails && { extraDetails: err.extraDetails }) });
};

module.exports = errorMiddleware;
