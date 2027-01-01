const mongoose = require('mongoose');
const Booking = require('../models/booking-model');
const Bus = require('../models/bus-model');
const Contact = require('../models/contact-model');
const Operator = require('../models/operator-model');
const Payment = require('../models/payment-model');
const Refund = require('../models/refund-model');
const Route = require('../models/route-model');
const Trip = require('../models/trip-model');
const User = require('../models/user-model');
const { TIME_ZONE_OFFSET } = require('../config/booking');

const DAY = 24 * 60 * 60 * 1000;

const sumOf = async (model, match, value) => {
  const [result] = await model.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: value } } }]);
  return result?.total ?? 0;
};

// `scope` is {} for admins and { operator } for bus company staff. Aggregations do not convert
// types, so the operator id must already be an ObjectId, which it is on req.user.
const getTotals = async (scope) => {
  const isAdmin = !scope.operator;
  const [
    bookings, allBookings, cancelled, passengers, buses, routes, upcomingTrips, grossRevenue, refunds,
    pendingRefunds, users, contacts, operators,
  ] = await Promise.all([
    Booking.countDocuments({ ...scope, status: 'confirmed' }),
    Booking.countDocuments(scope),
    Booking.countDocuments({ ...scope, status: 'cancelled' }),
    sumOf(Booking, { ...scope, status: 'confirmed' }, { $size: '$seats' }),
    Bus.countDocuments(scope),
    isAdmin ? Route.countDocuments() : Trip.distinct('route', scope).then((ids) => ids.length),
    Trip.countDocuments({ ...scope, status: 'scheduled', departureAt: mongoose.trusted({ $gt: new Date() }) }),
    sumOf(Payment, { ...scope, status: { $in: ['success', 'refunded'] } }, '$amount'),
    sumOf(Refund, { ...scope, status: 'completed' }, '$amount'),
    Refund.countDocuments({ ...scope, status: 'requested' }),
    isAdmin ? User.countDocuments() : undefined,
    isAdmin ? Contact.countDocuments() : undefined,
    isAdmin ? Operator.countDocuments() : undefined,
  ]);
  return {
    bookings, allBookings, cancelled, passengers, buses, routes, upcomingTrips, grossRevenue, refunds,
    netRevenue: grossRevenue - refunds, pendingRefunds, users, contacts, operators,
  };
};

const groupBy = (format, field) => ({ $dateToString: { format, date: field, timezone: TIME_ZONE_OFFSET } });

// Days and months are Nepal time. Days without bookings are filled in with zero.
const getCharts = async (scope, days) => {
  const since = new Date(Date.now() - (days - 1) * DAY);
  const yearAgo = new Date(Date.now() - 365 * DAY);
  const [daily, monthly, routes, operators] = await Promise.all([
    Booking.aggregate([
      { $match: { ...scope, createdAt: { $gte: since }, status: { $in: ['confirmed', 'cancelled'] } } },
      {
        $group: {
          _id: groupBy('%Y-%m-%d', '$createdAt'),
          confirmed: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { ...scope, paidAt: { $gte: yearAgo }, status: { $in: ['success', 'refunded'] } } },
      { $group: { _id: groupBy('%Y-%m', '$paidAt'), revenue: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: { ...scope, createdAt: { $gte: since }, status: 'confirmed' } },
      { $group: { _id: { from: '$from', to: '$to' }, bookings: { $sum: 1 }, seats: { $sum: { $size: '$seats' } } } },
      { $sort: { seats: -1, _id: 1 } },
      { $limit: 8 },
    ]),
    scope.operator
      ? []
      : Booking.aggregate([
          { $match: { createdAt: { $gte: since }, status: 'confirmed' } },
          { $group: { _id: '$operator', seats: { $sum: { $size: '$seats' } }, revenue: { $sum: '$paidAmount' } } },
          { $sort: { revenue: -1, _id: 1 } },
          { $limit: 8 },
          { $lookup: { from: Operator.collection.name, localField: '_id', foreignField: '_id', as: 'operator' } },
        ]),
  ]);

  const byDay = new Map(daily.map((row) => [row._id, row]));
  const nepalDay = (time) => new Date(time + 5.75 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return {
    daily: Array.from({ length: days }, (_, index) => {
      const date = nepalDay(since.getTime() + index * DAY);
      const row = byDay.get(date);
      return { date, confirmed: row?.confirmed ?? 0, cancelled: row?.cancelled ?? 0 };
    }),
    monthly: monthly.map((row) => ({ month: row._id, revenue: row.revenue })),
    routes: routes.map((row) => ({ route: `${row._id.from} to ${row._id.to}`, bookings: row.bookings, seats: row.seats })),
    operators: operators.map((row) => ({
      operator: row.operator[0]?.name ?? 'Yatayat (own buses)', seats: row.seats, revenue: row.revenue,
    })),
  };
};

module.exports = { getTotals, getCharts };
