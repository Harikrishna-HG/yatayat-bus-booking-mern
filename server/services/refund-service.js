const Booking = require('../models/booking-model');
const Payment = require('../models/payment-model');
const Refund = require('../models/refund-model');
const HttpError = require('../utils/http-error');
const { toPaisa } = require('../utils/money');

const DUPLICATE_KEY = 11000;

// Opening a refund only records that money is owed. Nothing here moves money: an admin sends it
// back in the gateway's own dashboard, then completes the refund with the gateway's reference.
const openRefund = async ({ payment, booking, amount, reason }) => {
  if (toPaisa(amount) <= 0) return null;
  try {
    return await Refund.create({
      payment: payment._id, booking: booking._id, user: booking.user, operator: booking.operator, amount, reason,
    });
  } catch (error) {
    // Already opened. There is one refund per payment.
    if (error.code === DUPLICATE_KEY) return Refund.findOne({ payment: payment._id });
    throw error;
  }
};

// Opens the refund a cancelled booking is owed. Safe to repeat.
const openCancellationRefund = async (booking) => {
  if (booking.refundOpened || !booking.payment || toPaisa(booking.refundAmount) <= 0) return;
  await openRefund({
    payment: { _id: booking.payment },
    booking,
    amount: booking.refundAmount,
    reason: booking.cancelledBy === 'trip' ? 'The trip was cancelled' : 'The booking was cancelled',
  });
  await Booking.updateOne({ _id: booking._id }, { refundOpened: true });
};

const closeRefund = async (id, { status, reference }, admin) => {
  const refund = await Refund.findOneAndUpdate(
    { _id: id, status: 'requested' },
    { status, reference, processedBy: admin._id, processedAt: new Date() },
    { returnDocument: 'after' },
  );
  if (!refund) {
    if (await Refund.exists({ _id: id })) throw new HttpError(409, 'This refund has already been processed');
    throw new HttpError(404, 'Refund not found');
  }
  if (status === 'completed') {
    await Payment.updateOne({ _id: refund.payment, amount: refund.amount, status: 'success' }, { status: 'refunded' });
  }
  return refund;
};

module.exports = { openRefund, openCancellationRefund, closeRefund };
