const mongoose = require('mongoose');
const Booking = require('../models/booking-model');
const Operator = require('../models/operator-model');
const Route = require('../models/route-model');
const Trip = require('../models/trip-model');
const HttpError = require('../utils/http-error');
const idParam = require('../utils/object-id');
const { parseQuery, contains } = require('../utils/query');
const sendPage = require('../utils/send-page');
const audit = require('../services/audit-service');
const { cancelTrip } = require('../services/booking-service');
const { getSettings } = require('../services/settings-service');
const { addTrips, updateTrip, publicTrip, publicTripWithSeats } = require('../services/trip-service');
const { tripSearchSchema, tripFilterSchema } = require('../validators/booking-validator');

const { trusted } = mongoose;
const BUS = { path: 'bus', select: 'busnumber name bustype category contact images rating ratingCount' };
const OPERATOR = { path: 'operator', select: 'name' };
// One day on one route. Far more than any real route has, and it keeps the answer small.
const MAX_RESULTS = 200;

const searchTrips = async (req, res) => {
  const { from, to, date, passengers = 1 } = parseQuery(tripSearchSchema, req.query);
  const suspended = await Operator.distinct('_id', { status: 'suspended' });
  const trips = await Trip.find({
    from,
    to,
    date,
    status: 'scheduled',
    departureAt: trusted({ $gt: new Date() }),
    operator: trusted({ $nin: suspended }),
  })
    .collation(Route.PLACE_COLLATION)
    .sort({ departureAt: 1 })
    .limit(MAX_RESULTS)
    .populate([BUS, OPERATOR])
    .lean();
  res.json(trips.map(publicTrip).filter((trip) => trip.availableSeats >= passengers));
};

const getTrip = async (req, res) => {
  const [trip, settings] = await Promise.all([
    Trip.findById(idParam(req, 'Trip not found')).populate([BUS, OPERATOR]).lean(),
    getSettings(),
  ]);
  if (!trip) throw new HttpError(404, 'Trip not found');
  res.json({
    ...publicTripWithSeats(trip),
    maxSeats: settings.maxSeatsPerBooking,
    holdMinutes: settings.holdMinutes,
  });
};

const addTrip = async (req, res) => {
  const result = await addTrips(req.body, req.scope);
  if (result.created) {
    await audit(req, 'add', 'trip', '', { count: result.created.length, skipped: result.skipped.length });
    return res.status(201).json({ created: result.created.map(publicTrip), skipped: result.skipped });
  }
  await audit(req, 'add', 'trip', result._id, { from: result.from, to: result.to, date: result.date });
  return res.status(201).json(publicTrip(result));
};

const editTrip = async (req, res) => {
  const trip = await updateTrip(idParam(req, 'Trip not found'), req.body, req.scope);
  await audit(req, 'edit', 'trip', trip._id, { date: trip.date, time: trip.time, price: trip.price });
  res.json(publicTrip(trip));
};

const removeTrip = async (req, res) => {
  const id = idParam(req, 'Trip not found');
  if (!(await Trip.exists({ _id: id, ...req.scope }))) throw new HttpError(404, 'Trip not found');
  await cancelTrip(id);
  await audit(req, 'cancel', 'trip', id);
  res.json({ message: 'Trip cancelled' });
};

// Upcoming trips start with the next one. All other lists start with the latest.
const listTrips = (req, res) => {
  const { view, date, search } = parseQuery(tripFilterSchema, req.query);
  const now = new Date();
  const views = {
    upcoming: { status: 'scheduled', departureAt: trusted({ $gt: now }) },
    past: { status: 'scheduled', departureAt: trusted({ $lte: now }) },
    cancelled: { status: 'cancelled' },
  };
  const place = search && trusted(contains(search));
  const direction = view === 'upcoming' ? 1 : -1;
  return sendPage(
    req, res, Trip,
    { ...req.scope, ...views[view], ...(date && { date }), ...(place && { $or: [{ from: place }, { to: place }] }) },
    { sort: { departureAt: direction, _id: direction }, populate: [BUS, OPERATOR], map: publicTrip },
  );
};

// The passenger list of one trip.
const getTripBookings = async (req, res) => {
  const trip = await Trip.findOne({ _id: idParam(req, 'Trip not found'), ...req.scope }).populate([BUS, OPERATOR]).lean();
  if (!trip) throw new HttpError(404, 'Trip not found');
  const bookings = await Booking.find({
    trip: trip._id,
    status: trusted({ $in: ['held', 'payment_pending', 'confirmed'] }),
  })
    .select('reference passengerName phone seats status boardingPoint checkedInAt')
    .lean();
  res.json({ ...publicTripWithSeats(trip), bookings });
};

module.exports = { searchTrips, getTrip, addTrip, editTrip, removeTrip, listTrips, getTripBookings };
