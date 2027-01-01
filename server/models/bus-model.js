const mongoose = require('mongoose');

const layoutSchema = new mongoose.Schema(
  {
    template: { type: String, enum: ['2+2', '2+1', 'sleeper', 'custom'], required: true },
    decks: [{ _id: false, name: String, rows: [[Number]] }],
  },
  { _id: false },
);

const busSchema = new mongoose.Schema(
  {
    // The registration number on the plate.
    busnumber: { type: String, required: true },
    name: { type: String, default: '' },
    // Empty means the bus is run by the platform itself.
    operator: { type: mongoose.Schema.Types.ObjectId, ref: 'Operator', default: null },
    bustype: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    contact: { type: Number, required: true },
    seats: { type: Number, required: true },
    layout: { type: layoutSchema, default: undefined },
    // Seats that are never sold, for example a broken one.
    disabledSeats: { type: [Number], default: [] },
    amenities: { type: [String], default: [] },
    images: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'maintenance', 'retired'], default: 'active' },
    // Kept up to date from the reviews.
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

busSchema.index({ operator: 1 });

module.exports = mongoose.model('Bus', busSchema);
module.exports.layoutSchema = layoutSchema;
