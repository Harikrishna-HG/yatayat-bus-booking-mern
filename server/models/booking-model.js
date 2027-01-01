const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const STATUSES = ['held', 'payment_pending', 'confirmed', 'cancelled', 'expired', 'failed'];

const bookingSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    trip: { type: ObjectId, ref: 'Trip', required: true },
    operator: { type: ObjectId, ref: 'Operator', default: null },
    passengerName: { type: String, required: true },
    phone: { type: String, required: true },
    boardingPoint: { type: String, default: '' },
    seats: { type: [Number], required: true },
    totalPrice: { type: Number, required: true },
    status: { type: String, enum: STATUSES, default: 'held' },
    // While unpaid: the moment the seats go back on sale.
    heldUntil: { type: Date, default: null },
    // Lets the browser repeat a request without booking twice.
    requestId: { type: String, select: false },

    // Copied from the trip, so the booking stays readable whatever happens to the trip.
    from: { type: String, required: true },
    to: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    departureAt: { type: Date, required: true },
    arrivalAt: { type: Date, default: null },
    bus: { type: ObjectId, ref: 'Bus' },
    busnumber: { type: String, required: true },
    busName: { type: String, default: '' },

    // Set when the booking is confirmed.
    payment: { type: ObjectId, ref: 'Payment' },
    paidAmount: { type: Number, default: 0 },
    confirmedAt: Date,
    ticketNumber: String,
    // The value inside the QR code. Only its holder can show it, so lists never include it.
    ticketCode: { type: String, select: false },
    checkedInAt: Date,

    // Set when the booking is cancelled.
    cancelledAt: Date,
    cancelledBy: { type: String, enum: ['customer', 'staff', 'trip'] },
    refundAmount: { type: Number, default: 0 },
    refundOpened: { type: Boolean, default: false },

    reviewed: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const whenSet = (field) => ({ unique: true, partialFilterExpression: { [field]: { $type: 'string' } } });

bookingSchema.index({ user: 1, _id: -1 });
bookingSchema.index({ trip: 1 });
bookingSchema.index({ operator: 1, _id: -1 });
bookingSchema.index({ status: 1, heldUntil: 1 });
bookingSchema.index({ reference: 1 }, whenSet('reference'));
bookingSchema.index({ ticketNumber: 1 }, whenSet('ticketNumber'));
bookingSchema.index({ ticketCode: 1 }, whenSet('ticketCode'));
bookingSchema.index({ user: 1, requestId: 1 }, whenSet('requestId'));

module.exports = mongoose.model('Booking', bookingSchema);
module.exports.STATUSES = STATUSES;
