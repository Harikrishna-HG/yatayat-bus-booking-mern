// One JSON object per line in production, so any log service can read it.
const SECRET_KEY = /password|secret|token|cookie|authorization|signature|mfa|^code$|ticketcode/i;

const redact = (value, depth = 0) => {
  if (value instanceof Error) return { name: value.name, message: value.message, stack: value.stack };
  if (!value || typeof value !== 'object' || depth > 4) return value;
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  if (typeof value.toJSON === 'function') return value.toJSON();
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, SECRET_KEY.test(key) ? '<hidden>' : redact(item, depth + 1)]),
  );
};

// Connect an error-monitoring service here: setErrorReporter((message, details) => ...).
let reportError = () => {};
const setErrorReporter = (reporter) => {
  reportError = reporter;
};

const write = (level, message, details = {}) => {
  const safe = redact(details);
  if (level === 'error') reportError(message, safe);
  const line =
    process.env.NODE_ENV === 'development'
      ? `${message}${Object.keys(safe).length ? ` ${JSON.stringify(safe)}` : ''}`
      : JSON.stringify({ time: new Date().toISOString(), level, message, ...safe });
  console[level](line);
};

module.exports = {
  info: (message, details) => write('info', message, details),
  warn: (message, details) => write('warn', message, details),
  error: (message, details) => write('error', message, details),
  setErrorReporter,
  redact,
};
