const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const reviewSchema = new mongoose.Schema(
  {
    booking: { type: ObjectId, ref: 'Booking', required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    bus: { type: ObjectId, ref: 'Bus', required: true },
    operator: { type: ObjectId, ref: 'Operator', default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

reviewSchema.index({ booking: 1 }, { unique: true });
reviewSchema.index({ bus: 1, _id: -1 });

module.exports = mongoose.model('Review', reviewSchema);
