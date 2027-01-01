const jwt = require('jsonwebtoken');
const { getConfig } = require('../config/env');

const COOKIE_NAME = 'yatayat_session';
const ALGORITHM = 'HS256';

// The token only identifies the user. Roles are always read from the database.
const signToken = (userId, version = 0) => {
  const { jwtSecret, jwtExpiresIn } = getConfig();
  return jwt.sign({ userId: String(userId), version }, jwtSecret, {
    algorithm: ALGORITHM,
    expiresIn: jwtExpiresIn,
  });
};

const verifyToken = (token) => jwt.verify(token, getConfig().jwtSecret, { algorithms: [ALGORITHM] });

const cookieOptions = () => {
  const { isProduction, cookieSameSite } = getConfig();
  return {
    httpOnly: true,
    // Browsers only accept SameSite=None on secure cookies.
    secure: isProduction || cookieSameSite === 'none',
    sameSite: cookieSameSite,
    path: '/',
  };
};

const startSession = (res, user) => {
  const token = signToken(user._id, user.sessionVersion ?? 0);
  const expires = new Date(jwt.decode(token).exp * 1000);
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), expires });
};

const endSession = (res) => res.clearCookie(COOKIE_NAME, cookieOptions());

module.exports = { COOKIE_NAME, signToken, verifyToken, startSession, endSession };
