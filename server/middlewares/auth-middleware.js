const mongoose = require('mongoose');
const Operator = require('../models/operator-model');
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
  const user = await User.findById(payload.userId);
  if (!user || user.status === 'suspended') return null;
  // A password change or "log out everywhere" makes older sessions invalid.
  return (payload.version ?? 0) === (user.sessionVersion ?? 0) ? user : null;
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

// Admins, and staff of an active bus company. `req.scope` limits every query to what they may see.
const requireStaff = [
  requireAuth,
  asyncHandler(async (req, res, next) => {
    if (req.user.isAdmin === true) {
      req.scope = {};
      return next();
    }
    const isActive = req.user.operator && (await Operator.exists({ _id: req.user.operator, status: 'active' }));
    if (!isActive) throw new HttpError(403, 'Staff access required');
    req.scope = { operator: req.user.operator };
    next();
  }),
];

module.exports = { findSessionUser, requireAuth, requireAdmin, requireStaff };
