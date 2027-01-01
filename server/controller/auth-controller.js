const bcrypt = require('bcryptjs');
const User = require('../models/user-model');
const HttpError = require('../utils/http-error');
const logger = require('../utils/logger');
const accounts = require('../services/account-service');
const { findSessionUser } = require('../middlewares/auth-middleware');
const { startSession, endSession } = require('../utils/session');

const DUPLICATE_KEY = 11000;

// Compared against when the email is unknown, so both failures take the same time.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

const publicUser = (user) => ({
  id: user._id.toString(),
  username: user.username,
  email: user.email,
  phone: user.phone,
  isAdmin: user.isAdmin === true,
  role: user.role,
  operator: user.operator ?? null,
  emailVerified: user.emailVerified === true,
  mfaEnabled: user.mfaEnabled === true,
});

// Sent after the answer, so neither its speed nor its outcome tells anything about the account.
const inBackground = (task) => task.catch((error) => logger.error('Account email failed', { error }));

const home = (req, res) => {
  res.status(200).send('Welcome to the server using router!');
};

// Registration Logic
const register = async (req, res) => {
  const { username, email, phone, password } = req.body;

  if (await User.findByEmail(email)) throw new HttpError(409, 'User Already Exists');

  try {
    // The model hashes the password before saving.
    const user = await User.create({ username, email, phone, password });
    res.status(201).json({ message: 'Registration successful', userId: user._id.toString() });
    inBackground(accounts.sendVerification(user));
  } catch (error) {
    // Two signups at the same moment: the unique index rejects the second.
    if (error.code === DUPLICATE_KEY) throw new HttpError(409, 'User Already Exists');
    throw error;
  }
};

// User login logic
const login = async (req, res) => {
  const { email, password, code } = req.body;

  const user = await User.findByEmail(email);
  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !passwordMatches) throw new HttpError(401, 'Invalid email or password');
  if (user.status === 'suspended') throw new HttpError(403, 'This account is suspended. Please contact support.');
  if (user.mfaEnabled) {
    if (!code) throw new HttpError(401, 'Enter the code from your authenticator app', 'MFA_REQUIRED');
    if (!(await accounts.useMfaCode(user._id, code))) {
      throw new HttpError(401, 'That code is not correct', 'MFA_REQUIRED');
    }
  }

  startSession(res, user);
  res.status(200).json({ message: 'Login successful', user: publicUser(user) });
};

const logout = (req, res) => {
  endSession(res);
  res.status(200).json({ message: 'Logged out' });
};

const logoutEverywhere = async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { sessionVersion: 1 } });
  endSession(res);
  res.json({ message: 'Logged out on all devices' });
};

// Answers 200 with null for visitors, so pages can ask without causing an error.
const me = async (req, res) => {
  const user = await findSessionUser(req);
  res.status(200).json({ user: user ? publicUser(user) : null });
};

const updateProfile = async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user._id, req.body, { returnDocument: 'after' });
  res.json({ user: publicUser(user) });
};

const changePassword = async (req, res) => {
  const user = await accounts.changePassword(req.user._id, req.body.currentPassword, req.body.newPassword);
  startSession(res, user); // other devices are signed out, this one stays
  res.json({ message: 'Password changed' });
};

const forgotPassword = (req, res) => {
  res.json({ message: 'If that email has an account, a link is on its way.' });
  inBackground(accounts.requestPasswordReset(req.body.email));
};

const resetPassword = async (req, res) => {
  await accounts.resetPassword(req.body.code, req.body.password);
  endSession(res);
  res.json({ message: 'Password changed. Please log in.' });
};

const sendVerification = async (req, res) => {
  if (req.user.emailVerified) throw new HttpError(409, 'Your email address is already confirmed');
  if (!(await accounts.sendVerification(req.user))) {
    throw new HttpError(503, 'Email is not available right now. Please try again later.');
  }
  res.json({ message: 'Check your inbox for the link' });
};

const verifyEmail = async (req, res) => {
  await accounts.verifyEmail(req.body.code);
  res.json({ message: 'Email address confirmed' });
};

const startMfa = async (req, res) => {
  res.json(await accounts.startMfa(req.user, req.body.password));
};

const setMfa = async (req, res) => {
  await accounts.setMfa(req.user, req.body.code, req.body.enabled);
  res.json({ message: req.body.enabled ? 'Two-step login is on' : 'Two-step login is off' });
};

module.exports = {
  home, register, login, logout, logoutEverywhere, me, updateProfile, changePassword, forgotPassword,
  resetPassword, sendVerification, verifyEmail, startMfa, setMfa,
};
