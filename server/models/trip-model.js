const mongoose = require('mongoose');
const { layoutSchema } = require('./bus-model');
const { PLACE_COLLATION } = require('./route-model');

const { ObjectId } = mongoose.Schema.Types;

// One bus driving one route at one date and time.
const tripSchema = new mongoose.Schema({
  bus: { type: ObjectId, ref: 'Bus', required: true },
  route: { type: ObjectId, ref: 'Route', required: true },
  operator: { type: ObjectId, ref: 'Operator', default: null },
  // Copied from the route and bus, so later edits do not change a trip that is on sale.
  from: { type: String, required: true },
  to: { type: String, required: true },
  stops: { type: [String], default: [] },
  boardingPoints: { type: [String], default: [] },
  amenities: { type: [String], default: [] },
  price: { type: Number, required: true },
  seats: { type: Number, required: true },
  layout: { type: layoutSchema, default: undefined },
  disabledSeats: { type: [Number], default: [] },
  date: { type: String, required: true }, // YYYY-MM-DD, Nepal time
  time: { type: String, required: true }, // HH:MM, Nepal time
  departureAt: { type: Date, required: true },
  arrivalAt: { type: Date, default: null }, // null when the travel time is unknown
  status: { type: String, enum: ['scheduled', 'cancelled'], default: 'scheduled' },
  // The only record of which seats are taken. Keeping it inside the trip lets MongoDB
  // check and claim several seats in one atomic update, so a seat is never sold twice.
  reservations: {
    type: [
      {
        _id: false,
        seat: Number,
        booking: mongoose.Schema.Types.ObjectId,
        user: mongoose.Schema.Types.ObjectId,
        // When an unpaid hold stops counting. null means the seat is sold.
        heldUntil: { type: Date, default: null },
      },
    ],
    default: [],
  },
});

tripSchema.index({ from: 1, to: 1, date: 1 }, { collation: PLACE_COLLATION });
tripSchema.index({ departureAt: -1 });
tripSchema.index({ operator: 1, departureAt: -1 });
// A bus cannot leave twice at the same moment.
tripSchema.index(
  { bus: 1, departureAt: 1 },
  { unique: true, partialFilterExpression: { status: 'scheduled' } },
);

module.exports = mongoose.model('Trip', tripSchema);
