const mongoose = require('mongoose');
const Booking = require('../models/booking-model');
const Bus = require('../models/bus-model');
const Route = require('../models/route-model');
const Trip = require('../models/trip-model');
const HttpError = require('../utils/http-error');
const idParam = require('../utils/object-id');
const parsePage = require('../utils/paging');
const { cancelTrip } = require('../services/booking-service');
const { tripSearchSchema } = require('../validators/booking-validator');
const { TIME_ZONE_OFFSET, MAX_SEATS_PER_TRIP } = require('../config/booking');

const DUPLICATE_KEY = 11000;
const BUS_FIELDS = 'busnumber bustype category contact';

// What anyone may see: how many seats are free, but not who holds them.
const publicTrip = (trip) => ({
  _id: trip._id,
  bus: trip.bus,
  from: trip.from,
  to: trip.to,
  date: trip.date,
  time: trip.time,
  price: trip.price,
  seats: trip.seats,
  availableSeats: trip.seats - trip.reservations.length,
  status: trip.status,
});

const searchTrips = async (req, res) => {
  const query = tripSearchSchema.safeParse(req.query);
  if (!query.success) throw new HttpError(400, 'Invalid search', query.error.issues[0].message);
  const { from, to, date } = query.data;

  const trips = await Trip.find({
    from,
    to,
    date,
    status: 'scheduled',
    departureAt: mongoose.trusted({ $gt: new Date() }),
  })
    .collation(Route.PLACE_COLLATION)
    .sort({ departureAt: 1 })
    .limit(100)
    .populate('bus', BUS_FIELDS)
    .lean();
  res.json(trips.map(publicTrip));
};

const getTrip = async (req, res) => {
  const trip = await Trip.findById(idParam(req, 'Trip not found')).populate('bus', BUS_FIELDS).lean();
  if (!trip) throw new HttpError(404, 'Trip not found');
  res.json({
    ...publicTrip(trip),
    takenSeats: trip.reservations.map(({ seat }) => seat).sort((a, b) => a - b),
    maxSeats: MAX_SEATS_PER_TRIP,
  });
};

const addTrip = async (req, res) => {
  const { busId, routeId, date, time, price } = req.body;
  const departureAt = new Date(`${date}T${time}:00${TIME_ZONE_OFFSET}`);
  if (departureAt <= new Date()) throw new HttpError(422, 'The departure must be in the future');

  const [bus, route] = await Promise.all([Bus.findById(busId), Route.findById(routeId)]);
  if (!bus) throw new HttpError(404, 'Bus not found');
  if (!route) throw new HttpError(404, 'Route not found');
  if (bus.seats < 1) throw new HttpError(422, 'This bus has no seats');

  const clash = { bus: bus._id, departureAt, status: 'scheduled' };
  if (await Trip.exists(clash)) throw new HttpError(409, 'This bus already has a trip at that time');
  try {
    const trip = await Trip.create({
      bus: bus._id, route: route._id, from: route.from, to: route.to,
      price, seats: bus.seats, date, time, departureAt,
    });
    res.status(201).json(publicTrip(trip));
  } catch (error) {
    if (error.code === DUPLICATE_KEY) throw new HttpError(409, 'This bus already has a trip at that time');
    throw error;
  }
};

const removeTrip = async (req, res) => {
  await cancelTrip(idParam(req, 'Trip not found'));
  res.json({ message: 'Trip cancelled' });
};

// Latest departure first.
const listTrips = async (req, res) => {
  const { skip, limit } = parsePage(req.query);
  const [trips, total] = await Promise.all([
    Trip.find({}).sort({ departureAt: -1, _id: -1 }).skip(skip).limit(limit).populate('bus', BUS_FIELDS).lean(),
    Trip.countDocuments(),
  ]);
  res.set('X-Total-Count', String(total)).json(trips.map(publicTrip));
};

const getTripBookings = async (req, res) => {
  const trip = await Trip.findById(idParam(req, 'Trip not found')).populate('bus', BUS_FIELDS).lean();
  if (!trip) throw new HttpError(404, 'Trip not found');
  const bookings = await Booking.find({ trip: trip._id, status: mongoose.trusted({ $ne: 'cancelled' }) })
    .select('passengerName phone seats status')
    .lean();
  res.json({ ...publicTrip(trip), bookings });
};

module.exports = { searchTrips, getTrip, addTrip, removeTrip, listTrips, getTripBookings };
