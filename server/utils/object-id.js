const mongoose = require('mongoose');
const HttpError = require('./http-error');

// Reads :id from the URL. A malformed id cannot exist, so it gets the same 404 as an unknown one.
const idParam = (req, notFoundMessage) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, notFoundMessage);
  return req.params.id;
};

module.exports = idParam;
