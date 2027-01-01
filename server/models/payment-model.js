const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const STATUSES = ['pending', 'initiated', 'success', 'failed', 'cancelled', 'refunded'];
const PROVIDERS = ['esewa', 'khalti', 'cash'];

const paymentSchema = new mongoose.Schema(
  {
    booking: { type: ObjectId, ref: 'Booking', required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    operator: { type: ObjectId, ref: 'Operator', default: null },
    provider: { type: String, enum: PROVIDERS, required: true },
    amount: { type: Number, required: true },
    // Our own id for this attempt. It is sent to the gateway.
    transactionId: { type: String, required: true },
    // The gateway's id for this attempt.
    providerRef: { type: String, default: '' },
    status: { type: String, enum: STATUSES, default: 'pending' },
    gatewayStatus: { type: String, default: '' },
    paidAt: Date,
    // True once a successful payment has either confirmed a booking or opened a refund.
    applied: { type: Boolean, default: false },
    // A person has to look at this one. See `note`.
    needsReview: { type: Boolean, default: false },
    note: { type: String, default: '' },
    checks: { type: Number, default: 0 },
    nextCheckAt: { type: Date, default: null },
    recordedBy: { type: ObjectId, ref: 'User' }, // cash only
  },
  { timestamps: true },
);

paymentSchema.index({ transactionId: 1 }, { unique: true });
paymentSchema.index({ booking: 1 });
paymentSchema.index({ status: 1, nextCheckAt: 1 });
paymentSchema.index({ status: 1, paidAt: 1 });
paymentSchema.index({ operator: 1, _id: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
module.exports.STATUSES = STATUSES;
module.exports.PROVIDERS = PROVIDERS;
