const mongoose = require('mongoose');

// "Kathmandu" and "kathmandu" are the same place.
const PLACE_COLLATION = { locale: 'en', strength: 2 };

const routeSchema = new mongoose.Schema({
  from: { type: String, required: true },
  to: { type: String, required: true },
  stops: { type: [String], default: [] },
  boardingPoints: { type: [String], default: [] },
  distanceKm: { type: Number, default: null },
  durationMinutes: { type: Number, default: null },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
});

routeSchema.index({ from: 1, to: 1 }, { unique: true, collation: PLACE_COLLATION });

const Route = mongoose.model('Route', routeSchema);

module.exports = Route;
module.exports.PLACE_COLLATION = PLACE_COLLATION;
