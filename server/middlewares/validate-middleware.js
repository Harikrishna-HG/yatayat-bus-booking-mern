const HttpError = require('../utils/http-error');

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return next(new HttpError(422, 'Fill the input properly', result.error.issues[0].message));
  }
  req.body = result.data;
  next();
};

module.exports = validate;
