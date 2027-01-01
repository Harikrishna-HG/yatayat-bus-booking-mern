const mongoose = require('mongoose');
const AuditLog = require('../models/audit-log-model');
const Booking = require('../models/booking-model');
const Operator = require('../models/operator-model');
const Payment = require('../models/payment-model');
const Refund = require('../models/refund-model');
const Review = require('../models/review-model');
const User = require('../models/user-model');
const { lastSweepAt } = require('../jobs/sweeper');
const HttpError = require('../utils/http-error');
const idParam = require('../utils/object-id');
const { parseQuery, contains } = require('../utils/query');
const sendPage = require('../utils/send-page');
const { getTotals, getCharts } = require('../services/analytics-service');
const audit = require('../services/audit-service');
const { isMailReady } = require('../services/mail-service');
const { listGateways } = require('../services/payment-service');
const { setReviewHidden } = require('../services/review-service');
const { getSettings, updateSettings } = require('../services/settings-service');
const { getConfig } = require('../config/env');
const { userFilterSchema, chartsSchema, auditFilterSchema } = require('../validators/admin-validator');

const { trusted } = mongoose;
const DUPLICATE_KEY = 11000;
const DAY = 24 * 60 * 60 * 1000;

const getStats = async (req, res) => res.json(await getTotals(req.scope));

const getAnalytics = async (req, res) => {
  res.json(await getCharts(req.scope, parseQuery(chartsSchema, req.query).days));
};

// What needs attention. A monitor can read this to raise an alert.
const getSystemStatus = async (req, res) => {
  const since = { createdAt: trusted({ $gte: new Date(Date.now() - DAY) }) };
  const [failedPayments, paymentsToReview, pendingRefunds, expiredBookings, confirmedBookings, gateways] =
    await Promise.all([
      Payment.countDocuments({ ...since, status: 'failed' }),
      Payment.countDocuments({ needsReview: true }),
      Refund.countDocuments({ status: 'requested' }),
      Booking.countDocuments({ ...since, status: trusted({ $in: ['expired', 'failed'] }) }),
      Booking.countDocuments({ ...since, status: 'confirmed' }),
      listGateways(),
    ]);
  res.json({
    last24Hours: { failedPayments, expiredBookings, confirmedBookings },
    paymentsToReview, pendingRefunds, gateways,
    paymentMode: getConfig().payments.mode,
    emailReady: isMailReady(),
    lastSweepAt: lastSweepAt(),
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
  });
};

const ROLE_FILTERS = {
  admin: { isAdmin: true },
  operator: { isAdmin: trusted({ $ne: true }), operator: trusted({ $ne: null }) },
  customer: { isAdmin: trusted({ $ne: true }), operator: null },
};

const USER_FIELDS = 'username email phone isAdmin operator status emailVerified mfaEnabled';

const listUsers = (req, res) => {
  const { search, role } = parseQuery(userFilterSchema, req.query);
  const text = search && trusted(contains(search));
  return sendPage(
    req, res, User,
    { ...ROLE_FILTERS[role], ...(text && { $or: [{ username: text }, { email: text }, { phone: text }] }) },
    { select: USER_FIELDS, populate: [{ path: 'operator', select: 'name' }] },
  );
};

const updateUser = async (req, res) => {
  const id = idParam(req, 'User not found');
  if (req.user._id.equals(id)) throw new HttpError(409, 'You cannot change your own role or status');
  const { role, operator, status } = req.body;
  if (role === 'operator' && !(await Operator.exists({ _id: operator }))) throw new HttpError(422, 'Choose a bus company');
  const user = await User.findByIdAndUpdate(
    id,
    {
      $set: { isAdmin: role === 'admin', operator: role === 'operator' ? operator : null, status },
      $inc: { sessionVersion: 1 }, // they log in again with the new rights
    },
    { returnDocument: 'after' },
  ).select(USER_FIELDS);
  if (!user) throw new HttpError(404, 'User not found');
  await audit(req, 'edit', 'user', id, { role, status, operator });
  res.json(user);
};

const listOperators = (req, res) => sendPage(req, res, Operator, {}, { sort: { name: 1 } });

const saveOperator = async (req, res, save) => {
  try {
    const operator = await save();
    if (!operator) throw new HttpError(404, 'Bus company not found');
    await audit(req, req.method === 'POST' ? 'add' : 'edit', 'operator', operator._id, {
      name: operator.name, status: operator.status,
    });
    res.status(req.method === 'POST' ? 201 : 200).json(operator);
  } catch (error) {
    if (error.code === DUPLICATE_KEY) throw new HttpError(409, 'A bus company with this name already exists');
    throw error;
  }
};

const addOperator = (req, res) => saveOperator(req, res, () => Operator.create(req.body));

const updateOperator = (req, res) => {
  const id = idParam(req, 'Bus company not found');
  return saveOperator(req, res, () => Operator.findByIdAndUpdate(id, req.body, { returnDocument: 'after' }));
};

const listReviews = (req, res) =>
  sendPage(req, res, Review, req.scope, {
    populate: [{ path: 'bus', select: 'busnumber name' }, { path: 'user', select: 'username' }],
  });

const hideReview = async (req, res) => {
  const review = await setReviewHidden(idParam(req, 'Review not found'), req.body.hidden);
  await audit(req, review.hidden ? 'hide' : 'show', 'review', review._id);
  res.json(review);
};

// The public part, for the customer site.
const getPublicSettings = async (req, res) => {
  const {
    fullRefundHours, partialRefundHours, partialRefundPercent, holdMinutes, maxSeatsPerBooking, busCategories,
    supportPhone, supportEmail,
  } = await getSettings();
  res.json({
    fullRefundHours, partialRefundHours, partialRefundPercent, holdMinutes, maxSeatsPerBooking, busCategories,
    supportPhone, supportEmail,
  });
};

const readSettings = async (req, res) => res.json(await getSettings());

const saveSettings = async (req, res) => {
  const settings = await updateSettings(req.body);
  await audit(req, 'edit', 'settings', 'platform', req.body);
  res.json(settings);
};

const listAuditLog = (req, res) => {
  const { entity } = parseQuery(auditFilterSchema, req.query);
  return sendPage(req, res, AuditLog, entity ? { entity } : {}, { populate: [{ path: 'actor', select: 'username' }] });
};

module.exports = {
  getStats, getAnalytics, getSystemStatus, listUsers, updateUser, listOperators, addOperator, updateOperator,
  listReviews, hideReview, getPublicSettings, readSettings, saveSettings, listAuditLog,
};
