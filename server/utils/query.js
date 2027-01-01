const HttpError = require('./http-error');

// Validates the query string and returns the clean values.
const parseQuery = (schema, query) => {
  const result = schema.safeParse(query);
  if (!result.success) throw new HttpError(400, 'Invalid search', result.error.issues[0].message);
  return result.data;
};

// Matches text anywhere, ignoring case. Special characters are taken literally.
const contains = (text) => ({ $regex: text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' });

module.exports = { parseQuery, contains };
