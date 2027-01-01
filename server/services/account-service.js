const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const User = require('../models/user-model');
const { getConfig } = require('../config/env');
const HttpError = require('../utils/http-error');
const { secretCode, hashCode } = require('../utils/random-code');
const totp = require('../utils/totp');
const { sendMail } = require('./mail-service');

const HOUR = 60 * 60 * 1000;
const { trusted } = mongoose;

// The code goes after the # so it never reaches server logs or other sites.
const link = (page, code) => `${getConfig().clientUrl}/${page}#${code}`;

const sendVerification = async (user) => {
  const code = secretCode();
  await User.updateOne(
    { _id: user._id },
    { verifyTokenHash: hashCode(code), verifyTokenExpires: new Date(Date.now() + 48 * HOUR) },
  );
  return sendMail({
    to: user.email,
    subject: 'Confirm your email address',
    text: `Open this link to confirm your email address. It works for 48 hours.\n\n${link('verify-email', code)}\n`,
  });
};

const verifyEmail = async (code) => {
  const user = await User.findOneAndUpdate(
    { verifyTokenHash: hashCode(code), verifyTokenExpires: trusted({ $gt: new Date() }) },
    { $set: { emailVerified: true }, $unset: { verifyTokenHash: 1, verifyTokenExpires: 1 } },
  );
  if (!user) throw new HttpError(400, 'This link is not valid any more. Ask for a new one.');
};

// Says nothing about whether the account exists.
const requestPasswordReset = async (email) => {
  const user = await User.findByEmail(email);
  if (!user || user.status === 'suspended') return;
  const code = secretCode();
  await User.updateOne(
    { _id: user._id },
    { resetTokenHash: hashCode(code), resetTokenExpires: new Date(Date.now() + HOUR) },
  );
  await sendMail({
    to: user.email,
    subject: 'Choose a new password',
    text:
      'Someone asked to reset the password of your Yatayat account. If it was not you, ignore this email.\n\n' +
      `This link works for one hour:\n${link('reset-password', code)}\n`,
  });
};

const resetPassword = async (code, password) => {
  // Taking the code out first means it can only be used once.
  const user = await User.findOneAndUpdate(
    { resetTokenHash: hashCode(code), resetTokenExpires: trusted({ $gt: new Date() }) },
    { $unset: { resetTokenHash: 1, resetTokenExpires: 1 } },
    { returnDocument: 'after' },
  );
  if (!user) throw new HttpError(400, 'This link is not valid any more. Ask for a new one.');
  user.password = password; // hashed by the model
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  user.emailVerified = true; // the code could only come from the mailbox
  await user.save();
};

const checkPassword = async (userId, password) => {
  const user = await User.findById(userId).select('+password');
  if (!(await bcrypt.compare(password, user.password))) throw new HttpError(422, 'Your current password is not correct');
  return user;
};

const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await checkPassword(userId, currentPassword);
  user.password = newPassword;
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  return user.save();
};

// Each code works once. The update fails when this code, or a later one, was already used.
const useMfaCode = async (userId, code) => {
  const user = await User.findById(userId).select('+mfaSecret +mfaLastStep');
  if (!user.mfaSecret) return false;
  const step = totp.findStep(totp.decrypt(user.mfaSecret), code);
  if (step === null) return false;
  const result = await User.updateOne(
    { _id: userId, mfaLastStep: trusted({ $lt: step }) },
    { mfaLastStep: step },
  );
  return result.modifiedCount === 1;
};

const startMfa = async (user, password) => {
  if (user.mfaEnabled) throw new HttpError(409, 'Two-step login is already on');
  await checkPassword(user._id, password);
  const secret = totp.createSecret();
  await User.updateOne({ _id: user._id }, { mfaSecret: totp.encrypt(secret), mfaLastStep: 0 });
  const label = encodeURIComponent(`Yatayat:${user.email}`);
  const uri = `otpauth://totp/${label}?secret=${secret}&issuer=Yatayat`;
  return { secret, qr: await QRCode.toDataURL(uri, { margin: 1, width: 320 }) };
};

const setMfa = async (user, code, enabled) => {
  if (user.mfaEnabled === enabled) return;
  if (!(await useMfaCode(user._id, code))) throw new HttpError(422, 'That code is not correct');
  await User.updateOne(
    { _id: user._id },
    enabled ? { mfaEnabled: true } : { $set: { mfaEnabled: false }, $unset: { mfaSecret: 1 } },
  );
};

module.exports = {
  sendVerification, verifyEmail, requestPasswordReset, resetPassword, changePassword, useMfaCode, startMfa, setMfa,
};
