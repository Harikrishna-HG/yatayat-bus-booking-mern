const mongoose = require('mongoose');

// "Kathmandu" and "kathmandu" are the same place.
const PLACE_COLLATION = { locale: 'en', strength: 2 };

const routeSchema = new mongoose.Schema({
  from: { type: String, required: true },
  to: { type: String, required: true },
});

routeSchema.index({ from: 1, to: 1 }, { unique: true, collation: PLACE_COLLATION });

const Route = mongoose.model('Route', routeSchema);

module.exports = Route;
module.exports.PLACE_COLLATION = PLACE_COLLATION;
