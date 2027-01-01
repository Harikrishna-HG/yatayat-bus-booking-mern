const Booking = require('../models/booking-model');
const Bus = require('../models/bus-model');
const Contact = require('../models/contact-model');
const Route = require('../models/route-model');
const User = require('../models/user-model');

const countPassengers = async () => {
  const [result] = await Booking.aggregate([
    { $match: { status: 'confirmed' } },
    { $group: { _id: null, seats: { $sum: { $size: '$seats' } } } },
  ]);
  return result?.seats ?? 0;
};

const getStats = async (req, res) => {
  const [bookings, passengers, routes, buses, contacts, users] = await Promise.all([
    Booking.countDocuments({ status: 'confirmed' }),
    countPassengers(),
    Route.countDocuments(),
    Bus.countDocuments(),
    Contact.countDocuments(),
    User.countDocuments(),
  ]);
  res.json({ bookings, passengers, routes, buses, contacts, users });
};

module.exports = { getStats };
