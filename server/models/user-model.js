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
  // Super administrator: may do everything.
  isAdmin: {
    type: Boolean,
    default: false,
  },
  // Set for bus company staff. They only see and change that company's data.
  operator: { type: mongoose.Schema.Types.ObjectId, ref: 'Operator', default: null },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  emailVerified: { type: Boolean, default: false },

  // Part of every session. Raising it signs the user out everywhere.
  sessionVersion: { type: Number, default: 0 },

  // Only hashes are stored, so a leaked database cannot be used to take over an account.
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: { type: Date, select: false },
  verifyTokenHash: { type: String, select: false },
  verifyTokenExpires: { type: Date, select: false },

  mfaEnabled: { type: Boolean, default: false },
  mfaSecret: { type: String, select: false }, // encrypted
  mfaLastStep: { type: Number, default: 0, select: false }, // stops a code being used twice
});

userSchema.virtual('role').get(function () {
  if (this.isAdmin === true) return 'admin';
  return this.operator ? 'operator' : 'customer';
});

userSchema.index({ email: 1 }, { unique: true, collation: EMAIL_COLLATION });
userSchema.index({ operator: 1 }, { partialFilterExpression: { operator: { $type: 'objectId' } } });
userSchema.index({ resetTokenHash: 1 }, { sparse: true });
userSchema.index({ verifyTokenHash: 1 }, { sparse: true });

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
