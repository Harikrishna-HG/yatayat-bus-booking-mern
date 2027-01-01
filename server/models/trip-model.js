const mongoose = require('mongoose');
const { PLACE_COLLATION } = require('./route-model');

// One bus driving one route at one date and time.
const tripSchema = new mongoose.Schema({
  bus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
  route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  // Copied from the route and bus, so later edits do not change a trip that is on sale.
  from: { type: String, required: true },
  to: { type: String, required: true },
  price: { type: Number, required: true },
  seats: { type: Number, required: true },
  date: { type: String, required: true }, // YYYY-MM-DD, Nepal time
  time: { type: String, required: true }, // HH:MM, Nepal time
  departureAt: { type: Date, required: true },
  status: { type: String, enum: ['scheduled', 'cancelled'], default: 'scheduled' },
  // The only record of which seats are taken. Keeping it inside the trip lets MongoDB
  // check and claim several seats in one atomic update, so a seat is never sold twice.
  reservations: {
    type: [{ _id: false, seat: Number, booking: mongoose.Schema.Types.ObjectId }],
    default: [],
  },
});

tripSchema.index({ from: 1, to: 1, date: 1 }, { collation: PLACE_COLLATION });
tripSchema.index({ departureAt: -1 });
// A bus cannot leave twice at the same moment.
tripSchema.index(
  { bus: 1, departureAt: 1 },
  { unique: true, partialFilterExpression: { status: 'scheduled' } },
);

const Trip = mongoose.model('Trip', tripSchema);

module.exports = Trip;
