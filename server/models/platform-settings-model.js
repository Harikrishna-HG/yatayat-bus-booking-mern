const mongoose = require('mongoose');

// One document for the whole platform. Missing fields use the defaults below.
const settingsSchema = new mongoose.Schema({
  _id: { type: String, default: 'platform' },
  holdMinutes: { type: Number, default: 5 },
  paymentMinutes: { type: Number, default: 15 },
  maxSeatsPerBooking: { type: Number, default: 6 },
  // Cancelling this many hours before departure, or earlier, returns everything.
  fullRefundHours: { type: Number, default: 24 },
  // Between the two limits a part is returned. Later than this, nothing.
  partialRefundHours: { type: Number, default: 2 },
  partialRefundPercent: { type: Number, default: 50 },
  esewaEnabled: { type: Boolean, default: true },
  khaltiEnabled: { type: Boolean, default: true },
  busCategories: { type: [String], default: ['Normal', 'Deluxe', 'AC', 'VIP', 'Sleeper'] },
  supportPhone: { type: String, default: '' },
  supportEmail: { type: String, default: '' },
});

module.exports = mongoose.model('PlatformSettings', settingsSchema);
