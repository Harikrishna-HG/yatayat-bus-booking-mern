const crypto = require('crypto');
const mongoose = require('mongoose');
const Booking = require('../models/booking-model');
const Payment = require('../models/payment-model');
const User = require('../models/user-model');
const { getConfig } = require('../config/env');
const HttpError = require('../utils/http-error');
const logger = require('../utils/logger');
const { toPaisa } = require('../utils/money');
const { startPayment, confirmBooking, canManage } = require('./booking-service');
const { sendMail } = require('./mail-service');
const { openRefund } = require('./refund-service');
const { getSettings } = require('./settings-service');
const esewa = require('./payments/esewa');
const khalti = require('./payments/khalti');

// The browser is never believed about a payment. Coming back from the gateway only makes the
// server ask the gateway itself, and the answer to that question decides.

const gateways = { esewa, khalti };
const { trusted } = mongoose;
const MINUTE = 60_000;
const OPEN = ['pending', 'initiated'];
// A gateway does not know a payment until the customer opens its page.
const NOT_FOUND_GRACE = 60 * MINUTE;
const GIVE_UP_AFTER = 72 * 60 * MINUTE;

const listGateways = async () => {
  const settings = await getSettings();
  return Object.entries(gateways).map(([id, gateway]) => ({
    id,
    name: gateway.name,
    configured: gateway.isConfigured(),
    enabled: settings[`${id}Enabled`],
    available: gateway.isConfigured() && settings[`${id}Enabled`],
  }));
};

const sendConfirmation = async (booking) => {
  const user = await User.findById(booking.user).select('email');
  if (!user) return;
  await sendMail({
    to: user.email,
    subject: `Your bus ticket ${booking.ticketNumber}`,
    text:
      `Your booking ${booking.reference} is confirmed.\n\n` +
      `${booking.from} to ${booking.to}\n${booking.date} at ${booking.time} (Nepal time)\n` +
      `Bus ${booking.busnumber}, seat ${booking.seats.join(', ')}\n\n` +
      `View or download the ticket: ${getConfig().clientUrl}/bookings/${booking.id}\n`,
  });
};

// A successful payment ends in exactly one of two ways: it confirms its booking, or it is owed
// back. Safe to repeat after a crash.
const applyPayment = async (payment) => {
  if (payment.applied) return;
  const booking = await confirmBooking(payment.booking, payment);
  if (booking?.payment?.equals(payment._id)) {
    const first = await Payment.updateOne({ _id: payment._id, applied: false }, { applied: true });
    if (first.modifiedCount === 1 && booking.status === 'confirmed') {
      sendConfirmation(booking).catch((error) => logger.error('Confirmation email failed', { error }));
    }
    return;
  }
  const source = booking ?? { _id: payment.booking, user: payment.user, operator: payment.operator };
  const reason =
    { confirmed: 'The booking was already paid', cancelled: 'The booking was cancelled before the payment arrived' }[
      booking?.status
    ] ?? 'The seats were no longer available';
  await openRefund({ payment, booking: source, amount: payment.amount, reason });
  await Payment.updateOne({ _id: payment._id }, { applied: true });
  logger.warn('Payment could not be used, refund opened', { payment: payment.id, reason });
};

const flagForReview = async (payment, note, gatewayStatus = payment.gatewayStatus) => {
  logger.error('Payment needs a person to look at it', { payment: payment.id, note });
  await Payment.updateOne({ _id: payment._id }, { needsReview: true, note, gatewayStatus, nextCheckAt: null });
};

const scheduleNextCheck = async (payment, gatewayStatus = payment.gatewayStatus) => {
  const age = Date.now() - payment.createdAt;
  if (age > GIVE_UP_AFTER) return flagForReview(payment, 'The gateway gave no final answer in 72 hours', gatewayStatus);
  // 1, 2, 4, 8 ... minutes, then every 6 hours.
  const wait = Math.min(2 ** payment.checks, 360) * MINUTE;
  return Payment.updateOne(
    { _id: payment._id },
    { $inc: { checks: 1 }, $set: { nextCheckAt: new Date(Date.now() + wait), gatewayStatus } },
  );
};

// Asks the gateway what happened and acts on it. Returns the up-to-date payment.
const settlePayment = async (payment) => {
  const reload = () => Payment.findById(payment._id);
  if (payment.status === 'success') {
    await applyPayment(payment);
    return reload();
  }
  if (payment.status === 'refunded' || !gateways[payment.provider]) return payment;

  let answer;
  try {
    answer = await gateways[payment.provider].lookup(payment);
  } catch (error) {
    logger.warn('Payment check failed', { payment: payment.id, provider: payment.provider, reason: error.message });
    await scheduleNextCheck(payment);
    return reload();
  }

  const { state, gatewayStatus, amountPaisa, providerRef } = answer;
  if (state === 'success') {
    if (amountPaisa !== toPaisa(payment.amount)) {
      await flagForReview(payment, 'The gateway reports a different amount', gatewayStatus);
      return reload();
    }
    await Payment.updateOne(
      { _id: payment._id, status: trusted({ $in: [...OPEN, 'failed', 'cancelled'] }) },
      {
        status: 'success', gatewayStatus, paidAt: new Date(), nextCheckAt: null, needsReview: false, note: '',
        ...(providerRef && { providerRef }),
      },
    );
    await applyPayment(await reload());
    return reload();
  }
  if (state === 'refunded') {
    await flagForReview(payment, 'The gateway reports a refund for a payment we never used', gatewayStatus);
    return reload();
  }

  const isOver =
    state === 'failed' || state === 'cancelled' ||
    (state === 'not_found' && Date.now() - payment.createdAt > NOT_FOUND_GRACE);
  if (isOver) {
    await Payment.updateOne(
      { _id: payment._id, status: trusted({ $in: OPEN }) },
      { status: state === 'cancelled' ? 'cancelled' : 'failed', gatewayStatus, nextCheckAt: null },
    );
  } else if (OPEN.includes(payment.status)) {
    await scheduleNextCheck(payment, gatewayStatus);
  }
  return reload();
};

const openPayments = (bookingId) => Payment.find({ booking: bookingId, status: trusted({ $in: OPEN }) });

// Checks every open payment of a booking. Returns the newest attempt's status.
const settleBooking = async (booking) => {
  for (const payment of await openPayments(booking._id)) await settlePayment(payment);
  const newest = await Payment.findOne({ booking: booking._id }).sort({ _id: -1 });
  return newest?.status ?? null;
};

const initiatePayment = async (bookingId, user, provider) => {
  const owned = { _id: bookingId, user: user._id };
  const found = await Booking.findOne(owned);
  if (!found) throw new HttpError(404, 'Booking not found');
  const gateway = (await listGateways()).find(({ id }) => id === provider);
  if (!gateway?.available) throw new HttpError(409, 'This payment method is not available right now');

  // An earlier attempt may have gone through. Never ask someone to pay twice.
  await settleBooking(found);
  const current = await Booking.findOne(owned);
  if (current.status === 'confirmed') return { booking: current, alreadyPaid: true };

  const booking = await startPayment(current);
  const payment = await Payment.create({
    booking: booking._id, user: user._id, operator: booking.operator, provider,
    amount: booking.totalPrice, transactionId: crypto.randomUUID(),
  });
  try {
    const { checkout, providerRef = '' } = await gateways[provider].initiate({
      payment, booking, returnUrl: `${getConfig().clientUrl}/payment/${payment.transactionId}`,
    });
    await Payment.updateOne(
      { _id: payment._id },
      { status: 'initiated', providerRef, nextCheckAt: new Date(Date.now() + MINUTE) },
    );
    return { booking, transactionId: payment.transactionId, checkout };
  } catch (error) {
    await Payment.updateOne({ _id: payment._id }, { status: 'failed', note: 'Could not reach the gateway' });
    logger.error('Payment could not be started', { provider, payment: payment.id, reason: error.message });
    throw new HttpError(502, `${gateway.name} could not be reached. Please try again or use another method.`);
  }
};

const verifyPayment = async (transactionId, user) => {
  const payment = await Payment.findOne({ transactionId, user: user._id });
  if (!payment) throw new HttpError(404, 'Payment not found');
  const settled = await settlePayment(payment);
  return { payment: settled, booking: await Booking.findById(payment.booking) };
};

// Money handed over at a counter. Staff are responsible for it, so it is audited by the caller.
const recordCash = async (bookingId, staff) => {
  const found = await Booking.findById(bookingId);
  if (!found || !canManage(found, staff)) throw new HttpError(404, 'Booking not found');
  await settleBooking(found);
  const current = await Booking.findById(bookingId);
  if (current.status === 'confirmed') throw new HttpError(409, 'This booking is already paid');
  const booking = await startPayment(current);
  const payment = await Payment.create({
    booking: booking._id, user: booking.user, operator: booking.operator, provider: 'cash',
    amount: booking.totalPrice, transactionId: crypto.randomUUID(), status: 'success', paidAt: new Date(),
    recordedBy: staff._id,
  });
  await applyPayment(payment);
  const confirmed = await Booking.findById(bookingId);
  if (!confirmed.payment?.equals(payment._id)) {
    throw new HttpError(409, 'The booking ended before the cash was recorded. A refund was opened.');
  }
  return confirmed;
};

// Finds payments whose customer never came back to the site.
const sweepPayments = async () => {
  const now = new Date();
  const due = await Payment.find({ status: trusted({ $in: OPEN }), nextCheckAt: trusted({ $lte: now }) })
    .sort({ nextCheckAt: 1 })
    .limit(50);
  // Left behind by a crash between two steps. The delay keeps clear of requests still running.
  const unfinished = await Payment.find({
    $or: [
      { status: 'success', applied: false },
      { status: 'pending', nextCheckAt: null },
    ],
    needsReview: false,
    createdAt: trusted({ $lte: new Date(now - MINUTE) }),
  }).limit(50);
  for (const payment of [...due, ...unfinished]) {
    try {
      await settlePayment(payment);
    } catch (error) {
      logger.error('Could not settle a payment', { payment: payment.id, error });
    }
  }
  return due.length + unfinished.length;
};

module.exports = {
  listGateways, initiatePayment, verifyPayment, settlePayment, settleBooking, recordCash, sweepPayments,
};
