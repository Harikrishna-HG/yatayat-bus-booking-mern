const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
    passengerName: { type: String, required: true },
    phone: { type: String, required: true },
    seats: { type: [Number], required: true },
    totalPrice: { type: Number, required: true },
    // pending only lasts while the seats are being claimed.
    status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
    // Copied from the trip, so the booking stays readable whatever happens to the trip.
    from: { type: String, required: true },
    to: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    departureAt: { type: Date, required: true },
    busnumber: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

bookingSchema.index({ user: 1, _id: -1 });
bookingSchema.index({ trip: 1 });

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = Booking;
