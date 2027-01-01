const mongoose = require('mongoose');
const Booking = require('../models/booking-model');
const Payment = require('../models/payment-model');
const Refund = require('../models/refund-model');
const HttpError = require('../utils/http-error');
const idParam = require('../utils/object-id');
const sendPage = require('../utils/send-page');
const { parseQuery, contains } = require('../utils/query');
const audit = require('../services/audit-service');
const bookingService = require('../services/booking-service');
const paymentService = require('../services/payment-service');
const { addReview } = require('../services/review-service');
const { getSettings } = require('../services/settings-service');
const tickets = require('../services/ticket-service');
const { bookingFilterSchema, myBookingsSchema } = require('../validators/booking-validator');

const NOT_FOUND = 'Booking not found';
const { trusted } = mongoose;

const withQuote = (booking, settings, options) => ({
  ...(booking.toObject?.() ?? booking),
  refundQuote: bookingService.quoteRefund(booking, settings, options),
});

const createBooking = async (req, res) => {
  const booking = (await bookingService.createBooking(req.user, req.body)).toObject();
  delete booking.ticketCode; // only the ticket itself shows it
  delete booking.requestId;
  res.status(201).json(booking);
};

const cancelBooking = async (req, res) => {
  const booking = await bookingService.cancelBooking(idParam(req, NOT_FOUND), req.user);
  if (!booking.user.equals(req.user._id)) {
    await audit(req, 'cancel', 'booking', booking._id, { refundAmount: booking.refundAmount });
  }
  res.json(booking);
};

const listMyBookings = async (req, res) => {
  const { view } = parseQuery(myBookingsSchema, req.query);
  const now = new Date();
  const filters = {
    upcoming: {
      departureAt: trusted({ $gt: now }),
      status: trusted({ $in: ['held', 'payment_pending', 'confirmed'] }),
    },
    past: { departureAt: trusted({ $lte: now }), status: 'confirmed' },
    cancelled: { status: trusted({ $in: ['cancelled', 'expired', 'failed'] }) },
  };
  const settings = await getSettings();
  await sendPage(req, res, Booking, { user: req.user._id, ...filters[view] }, {
    map: (booking) => withQuote(booking, settings),
  });
};

const getMyBooking = async (req, res) => {
  const booking = await Booking.findOne({ _id: idParam(req, NOT_FOUND), user: req.user._id });
  if (!booking) throw new HttpError(404, NOT_FOUND);
  const [settings, payment, refund] = await Promise.all([
    getSettings(),
    Payment.findOne({ booking: booking._id }).sort({ _id: -1 }).select('provider status amount transactionId'),
    Refund.findOne({ booking: booking._id }).select('amount status reason'),
  ]);
  res.json({ ...withQuote(booking, settings), latestPayment: payment, refund });
};

const payBooking = async (req, res) => {
  res.json(await paymentService.initiatePayment(idParam(req, NOT_FOUND), req.user, req.body.provider));
};

const getTicket = async (req, res) => {
  const booking = await tickets.findOwnTicket(idParam(req, NOT_FOUND), req.user);
  const qr = await tickets.qrImage(booking);
  const { ticketCode, ...ticket } = booking.toObject();
  res.set('Cache-Control', 'private, no-store').json({ ...ticket, qr });
};

const downloadTicket = async (req, res) => {
  const booking = await tickets.findOwnTicket(idParam(req, NOT_FOUND), req.user);
  const pdf = await tickets.ticketPdf(booking);
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="yatayat-${booking.ticketNumber}.pdf"`,
    'Cache-Control': 'private, no-store',
  });
  pdf.pipe(res);
};

const reviewBooking = async (req, res) => {
  res.status(201).json(await addReview(idParam(req, NOT_FOUND), req.user, req.body));
};

// Staff only, from here on. req.scope keeps bus companies apart.

const STATUS_GROUPS = { unpaid: ['held', 'payment_pending'], lapsed: ['expired', 'failed'] };

const listAllBookings = async (req, res) => {
  const { status, search, date } = parseQuery(bookingFilterSchema, req.query);
  const text = search && trusted(contains(search));
  await sendPage(req, res, Booking, {
    ...req.scope,
    ...(status && { status: STATUS_GROUPS[status] ? trusted({ $in: STATUS_GROUPS[status] }) : status }),
    ...(date && { date }),
    ...(text && { $or: ['reference', 'ticketNumber', 'passengerName', 'phone'].map((field) => ({ [field]: text })) }),
  });
};

const getBookingDetails = async (req, res) => {
  const booking = await Booking.findOne({ _id: idParam(req, NOT_FOUND), ...req.scope }).populate('user', 'username email phone');
  if (!booking) throw new HttpError(404, NOT_FOUND);
  const [settings, payments, refunds] = await Promise.all([
    getSettings(),
    Payment.find({ booking: booking._id }).sort({ _id: -1 }).lean(),
    Refund.find({ booking: booking._id }).sort({ _id: -1 }).lean(),
  ]);
  res.json({ ...withQuote(booking, settings, { isStaff: true }), payments, refunds });
};

const recordCash = async (req, res) => {
  const booking = await paymentService.recordCash(idParam(req, NOT_FOUND), req.user);
  await audit(req, 'cash payment', 'booking', booking._id, { amount: booking.paidAmount });
  res.json(booking);
};

const verifyTicket = async (req, res) => {
  const result = await tickets.verifyTicket(req.body, req.scope);
  if (req.body.checkIn && result.valid) await audit(req, 'check in', 'booking', result.ticket._id);
  res.json(result);
};

module.exports = {
  createBooking, cancelBooking, listMyBookings, getMyBooking, payBooking, getTicket, downloadTicket,
  reviewBooking, listAllBookings, getBookingDetails, recordCash, verifyTicket,
};
