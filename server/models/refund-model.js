const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const STATUSES = ['requested', 'completed', 'rejected'];

const refundSchema = new mongoose.Schema(
  {
    payment: { type: ObjectId, ref: 'Payment', required: true },
    booking: { type: ObjectId, ref: 'Booking', required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    operator: { type: ObjectId, ref: 'Operator', default: null },
    amount: { type: Number, required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: STATUSES, default: 'requested' },
    // The gateway's refund id, typed in by the admin who sent the money back.
    reference: { type: String, default: '' },
    processedBy: { type: ObjectId, ref: 'User' },
    processedAt: Date,
  },
  { timestamps: true },
);

// One refund per payment, so a repeated cancellation can never pay out twice.
refundSchema.index({ payment: 1 }, { unique: true });
refundSchema.index({ status: 1, _id: -1 });
refundSchema.index({ booking: 1 });

module.exports = mongoose.model('Refund', refundSchema);
module.exports.STATUSES = STATUSES;
