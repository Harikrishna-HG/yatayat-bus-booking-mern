const mongoose = require('mongoose');
const User = require('../models/user-model');
const HttpError = require('../utils/http-error');
const asyncHandler = require('../utils/async-handler');
const { COOKIE_NAME, verifyToken } = require('../utils/session');

// Returns the signed-in user, or null when the session is missing, invalid or expired.
// Reading the user every time means a removed admin loses access immediately.
const findSessionUser = async (req) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return null;
  }
  if (!mongoose.isValidObjectId(payload.userId)) return null;
  return User.findById(payload.userId);
};

const requireAuth = asyncHandler(async (req, res, next) => {
  const user = await findSessionUser(req);
  if (!user) throw new HttpError(401, 'Please log in to continue');
  req.user = user;
  next();
});

const requireAdmin = [
  requireAuth,
  (req, res, next) => {
    if (req.user.isAdmin !== true) return next(new HttpError(403, 'Admin access required'));
    next();
  },
];

module.exports = { findSessionUser, requireAuth, requireAdmin };
