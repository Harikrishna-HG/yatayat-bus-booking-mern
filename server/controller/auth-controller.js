const bcrypt = require('bcryptjs');
const User = require('../models/user-model');
const HttpError = require('../utils/http-error');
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
});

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
  } catch (error) {
    // Two signups at the same moment: the unique index rejects the second.
    if (error.code === DUPLICATE_KEY) throw new HttpError(409, 'User Already Exists');
    throw error;
  }
};

// User login logic
const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findByEmail(email);
  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !passwordMatches) throw new HttpError(401, 'Invalid email or password');

  startSession(res, user._id);
  res.status(200).json({ message: 'Login successful', user: publicUser(user) });
};

const logout = (req, res) => {
  endSession(res);
  res.status(200).json({ message: 'Logged out' });
};

// Answers 200 with null for visitors, so pages can ask without causing an error.
const me = async (req, res) => {
  const user = await findSessionUser(req);
  res.status(200).json({ user: user ? publicUser(user) : null });
};

module.exports = { home, register, login, logout, me };
