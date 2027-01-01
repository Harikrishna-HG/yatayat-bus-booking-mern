const Booking = require('../models/booking-model');
const HttpError = require('../utils/http-error');
const idParam = require('../utils/object-id');
const parsePage = require('../utils/paging');
const bookingService = require('../services/booking-service');
const { bookingFilterSchema } = require('../validators/booking-validator');

const sendPage = async (req, res, filter) => {
  const { skip, limit } = parsePage(req.query);
  const [bookings, total] = await Promise.all([
    Booking.find(filter).sort({ _id: -1 }).skip(skip).limit(limit).lean(),
    Booking.countDocuments(filter),
  ]);
  res.set('X-Total-Count', String(total)).json(bookings);
};

const createBooking = async (req, res) => {
  res.status(201).json(await bookingService.createBooking(req.user, req.body));
};

const cancelBooking = async (req, res) => {
  res.json(await bookingService.cancelBooking(idParam(req, 'Booking not found'), req.user));
};

const listMyBookings = (req, res) => sendPage(req, res, { user: req.user._id });

const listAllBookings = (req, res) => {
  const filter = bookingFilterSchema.safeParse(req.query);
  if (!filter.success) throw new HttpError(400, 'Invalid status');
  return sendPage(req, res, filter.data);
};

module.exports = { createBooking, cancelBooking, listMyBookings, listAllBookings };
