const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

// Makes email comparison case-insensitive without changing stored addresses.
const EMAIL_COLLATION = { locale: 'en', strength: 2 };

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
  },
  phone: {
    type: String,
    required: true,
  },
  password: {
    type: String,
    required: true,
    // Never returned unless a query asks for it with select('+password').
    select: false,
  },
  isAdmin: {
    type: Boolean,
    default: false,
  },
});

userSchema.index({ email: 1 }, { unique: true, collation: EMAIL_COLLATION });

// secure the password
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.statics.findByEmail = async function (email) {
  const matches = await this.find({ email }).collation(EMAIL_COLLATION).select('+password').limit(5);
  // Older data may hold addresses that differ only by case, so prefer the exact one.
  return matches.find((user) => user.email === email) || matches[0] || null;
};

const User = mongoose.model('User', userSchema);

module.exports = User;
module.exports.EMAIL_COLLATION = EMAIL_COLLATION;
