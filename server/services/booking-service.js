const mongoose = require('mongoose');
const Booking = require('../models/booking-model');
const Bus = require('../models/bus-model');
const Operator = require('../models/operator-model');
const Trip = require('../models/trip-model');
const HttpError = require('../utils/http-error');
const logger = require('../utils/logger');
const { roundRupees } = require('../utils/money');
const { readableCode, secretCode } = require('../utils/random-code');
const { openCancellationRefund } = require('./refund-service');
const { getSettings } = require('./settings-service');

// Booking states:
//   held -> payment_pending -> confirmed -> cancelled
//   held or payment_pending -> cancelled, or -> expired / failed when the time runs out
//
// How this stays correct without multi-document transactions:
//   - The trip document is the only record of who has a seat, and claimSeats changes it in one
//     atomic step. Two bookings can therefore never hold the same seat.
//   - Every status change names the status it expects, so only one of two racing changes wins.
//   - A crash between two steps leaves an unpaid hold that runs out by itself, or work that the
//     sweeper (jobs/sweeper.js) repeats. Every step is safe to repeat.

const UNPAID = ['held', 'payment_pending'];
// A payment can arrive after the hold ran out. It still counts if the seats are free.
const CONFIRMABLE = [...UNPAID, 'expired', 'failed'];
const DUPLICATE_KEY = 11000;
const HOUR = 60 * 60 * 1000;

const { trusted } = mongoose; // marks operators as ours, not user input

const isReserved = (reservation, now = new Date()) => !reservation.heldUntil || reservation.heldUntil > now;

const releaseSeats = (booking) =>
  Trip.updateOne({ _id: booking.trip }, { $pull: { reservations: { booking: booking._id } } });

// Only removes holds that have run out. A payment may be confirming this booking right now,
// and its seats must stay.
const releaseExpiredSeats = (booking, now) =>
  Trip.updateOne(
    { _id: booking.trip },
    { $pull: { reservations: { booking: booking._id, heldUntil: { $lte: now } } } },
  );

// Gives all the seats to the booking, or none. Repeating it only changes `heldUntil`, so the same
// step makes a hold, extends it, and turns it into a sale (heldUntil = null).
const claimSeats = async (booking, heldUntil, maxSeats) => {
  const now = new Date();
  const filter = {
    _id: booking.trip,
    status: 'scheduled',
    departureAt: trusted({ $gt: now }),
    // Nobody else has any of these seats. Holds that ran out do not count.
    reservations: trusted({
      $not: {
        $elemMatch: {
          seat: { $in: [...booking.seats] },
          booking: { $ne: booking._id },
          $or: [{ heldUntil: null }, { heldUntil: { $gt: now } }],
        },
      },
    }),
  };
  if (maxSeats) {
    const mine = {
      $filter: {
        input: '$reservations',
        as: 'r',
        cond: {
          $and: [
            { $eq: ['$$r.user', booking.user] },
            { $ne: ['$$r.booking', booking._id] },
            { $or: [{ $lte: ['$$r.heldUntil', null] }, { $gt: ['$$r.heldUntil', now] }] },
          ],
        },
      },
    };
    filter.$expr = trusted({ $lte: [{ $size: mine }, maxSeats - booking.seats.length] });
  }

  const entries = booking.seats.map((seat) => ({ seat, booking: booking._id, user: booking.user, heldUntil }));
  const others = {
    $filter: {
      input: '$reservations',
      as: 'r',
      cond: { $and: [{ $ne: ['$$r.booking', booking._id] }, { $not: [{ $in: ['$$r.seat', [...booking.seats]] }] }] },
    },
  };
  const result = await Trip.updateOne(
    filter,
    [{ $set: { reservations: { $concatArrays: [others, entries] } } }],
    { updatePipeline: true },
  );
  return result.matchedCount === 1;
};

// Explains why claimSeats said no.
const claimError = async (booking, maxSeats) => {
  const trip = await Trip.findById(booking.trip).lean();
  if (!trip || trip.status !== 'scheduled') return new HttpError(409, 'This trip is no longer available');
  const isTaken = trip.reservations.some(
    (r) => booking.seats.includes(r.seat) && !r.booking.equals(booking._id) && isReserved(r),
  );
  return isTaken
    ? new HttpError(409, 'One of these seats was just taken. Please choose again.')
    : new HttpError(409, `You can book at most ${maxSeats} seats on a trip`);
};

const minutesFromNow = (minutes, trip) =>
  new Date(Math.min(Date.now() + minutes * 60_000, trip.departureAt.getTime()));

const createBooking = async (user, { tripId, seats, passengerName, phone, boardingPoint = '', requestId }) => {
  if (requestId) {
    const earlier = await Booking.findOne({ user: user._id, requestId });
    if (earlier) return earlier;
  }

  const [trip, settings] = await Promise.all([Trip.findById(tripId), getSettings()]);
  if (!trip || trip.status !== 'scheduled') throw new HttpError(404, 'This trip is not available');
  if (trip.departureAt <= new Date()) throw new HttpError(409, 'This trip has already left');
  if (trip.operator && !(await Operator.exists({ _id: trip.operator, status: 'active' }))) {
    throw new HttpError(404, 'This trip is not available');
  }
  if (seats.some((seat) => seat > trip.seats)) throw new HttpError(422, 'That seat does not exist on this bus');
  if (seats.some((seat) => trip.disabledSeats.includes(seat))) throw new HttpError(409, 'That seat is not for sale');
  if (boardingPoint && !trip.boardingPoints.includes(boardingPoint)) {
    throw new HttpError(422, 'Choose a boarding point from the list');
  }
  const maxSeats = settings.maxSeatsPerBooking;
  if (seats.length > maxSeats) throw new HttpError(422, `You can book at most ${maxSeats} seats on a trip`);

  const bus = await Bus.findById(trip.bus).select('busnumber name').lean();
  let booking;
  try {
    booking = await Booking.create({
      reference: readableCode('YT', 8),
      user: user._id,
      trip: trip._id,
      operator: trip.operator,
      passengerName,
      phone,
      boardingPoint,
      requestId,
      seats: [...seats].sort((a, b) => a - b),
      totalPrice: roundRupees(trip.price * seats.length), // never taken from the browser
      heldUntil: minutesFromNow(settings.holdMinutes, trip),
      from: trip.from,
      to: trip.to,
      date: trip.date,
      time: trip.time,
      departureAt: trip.departureAt,
      arrivalAt: trip.arrivalAt,
      bus: trip.bus,
      busnumber: bus?.busnumber ?? 'Unknown',
      busName: bus?.name ?? '',
    });
  } catch (error) {
    // The same request arrived twice at the same moment.
    if (error.code === DUPLICATE_KEY && requestId) {
      const earlier = await Booking.findOne({ user: user._id, requestId });
      if (earlier) return earlier;
    }
    throw error;
  }

  if (!(await claimSeats(booking, booking.heldUntil, maxSeats))) {
    const reason = await claimError(booking, maxSeats);
    await Booking.deleteOne({ _id: booking._id });
    throw reason;
  }
  // A free trip has no payment to wait for.
  return booking.totalPrice === 0 ? confirmBooking(booking._id) : booking;
};

// Called once, when the customer first goes to pay. Trying again does not add time, so unpaid
// seats cannot be kept for ever.
const startPayment = async (booking) => {
  if (booking.status === 'payment_pending' && booking.heldUntil > new Date()) return booking;
  if (booking.status !== 'held' || booking.heldUntil <= new Date()) {
    throw new HttpError(409, 'The time to pay has run out. Please choose your seats again.');
  }
  const { paymentMinutes } = await getSettings();
  const heldUntil = minutesFromNow(paymentMinutes, booking);
  if (!(await claimSeats(booking, heldUntil))) {
    throw new HttpError(409, 'These seats are no longer available. Please choose again.');
  }
  const updated = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'held' },
    { status: 'payment_pending', heldUntil },
    { returnDocument: 'after' },
  );
  if (updated) return updated;

  // Something else changed the booking in between.
  const current = await Booking.findById(booking._id);
  if (current.status === 'payment_pending') return current;
  if (current.status !== 'confirmed') await releaseSeats(booking);
  throw new HttpError(409, 'This booking can no longer be paid');
};

// Only call this with a payment the server has verified, or for a free trip.
// Returns the booking. The caller checks whether it was this payment that confirmed it.
const confirmBooking = async (id, payment) => {
  const booking = await Booking.findById(id);
  if (!booking || !CONFIRMABLE.includes(booking.status)) return booking;
  // The seats first: a confirmed booking must always have its seats.
  if (!(await claimSeats(booking, null))) return booking;

  const confirmed = await Booking.findOneAndUpdate(
    { _id: id, status: trusted({ $in: CONFIRMABLE }) },
    {
      status: 'confirmed',
      heldUntil: null,
      confirmedAt: new Date(),
      payment: payment?._id,
      paidAmount: payment?.amount ?? 0,
      ticketNumber: readableCode('TK', 10),
      ticketCode: secretCode(),
    },
    { returnDocument: 'after' },
  );
  if (confirmed) return confirmed;

  const current = await Booking.findById(id);
  if (current?.status !== 'confirmed') await releaseSeats(booking); // cancelled meanwhile
  return current;
};

// Ends an unpaid booking whose time has run out.
const expireBooking = async (booking, status = 'expired') => {
  const now = new Date();
  await Booking.updateOne(
    { _id: booking._id, status: trusted({ $in: UNPAID }), heldUntil: trusted({ $lte: now }) },
    { status },
  );
  await releaseExpiredSeats(booking, now);
};

// What the customer would get back by cancelling now.
const quoteRefund = (booking, settings, { isStaff = false } = {}) => {
  if (booking.status !== 'confirmed' || !booking.paidAmount) return 0;
  const hoursLeft = (booking.departureAt - Date.now()) / HOUR;
  if (isStaff || hoursLeft >= settings.fullRefundHours) return booking.paidAmount;
  if (hoursLeft >= settings.partialRefundHours) {
    return roundRupees((booking.paidAmount * settings.partialRefundPercent) / 100);
  }
  return 0;
};

const canManage = (booking, user) =>
  user.isAdmin === true || Boolean(user.operator && booking.operator?.equals(user.operator));

// The status changes first. If the seats were freed first, a crash could leave a confirmed
// booking whose seats belong to someone else. Repeating a cancellation is safe.
const cancelBooking = async (id, user) => {
  const settings = await getSettings();
  // A second try is only needed when a payment confirms the booking at the same moment.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const booking = await Booking.findById(id);
    const isStaff = Boolean(booking) && canManage(booking, user);
    // The same answer for "missing" and "not yours", so ids cannot be probed.
    if (!booking || (!booking.user.equals(user._id) && !isStaff)) throw new HttpError(404, 'Booking not found');

    if (booking.status === 'cancelled') {
      await releaseSeats(booking);
      await openCancellationRefund(booking);
      return booking;
    }
    if (!isStaff && booking.departureAt <= new Date()) {
      throw new HttpError(409, 'This trip has already left, so it cannot be cancelled');
    }
    if (!isStaff && booking.checkedInAt) throw new HttpError(409, 'This ticket has already been used');
    if (['expired', 'failed'].includes(booking.status)) throw new HttpError(409, 'This booking has already ended');

    const cancelled = await Booking.findOneAndUpdate(
      { _id: booking._id, status: booking.status },
      {
        status: 'cancelled',
        heldUntil: null,
        cancelledAt: new Date(),
        cancelledBy: isStaff && !booking.user.equals(user._id) ? 'staff' : 'customer',
        refundAmount: quoteRefund(booking, settings, { isStaff }),
      },
      { returnDocument: 'after' },
    );
    if (cancelled) {
      await releaseSeats(cancelled);
      await openCancellationRefund(cancelled);
      return cancelled;
    }
  }
  throw new HttpError(409, 'This booking is being changed. Please try again.');
};

// Safe to repeat. The sweeper finishes a cancellation that was interrupted.
const cancelTrip = async (id) => {
  // From here on no seat can be claimed, so the list of bookings to cancel is complete.
  const trip = await Trip.findByIdAndUpdate(id, { status: 'cancelled' });
  if (!trip) throw new HttpError(404, 'Trip not found');
  const wasConfirmed = { $eq: ['$status', 'confirmed'] };
  await Booking.updateMany(
    { trip: trip._id, status: trusted({ $in: [...UNPAID, 'confirmed'] }) },
    [
      {
        $set: {
          status: 'cancelled',
          heldUntil: null,
          cancelledAt: new Date(),
          cancelledBy: 'trip',
          refundAmount: { $cond: [wasConfirmed, { $ifNull: ['$paidAmount', 0] }, 0] },
        },
      },
    ],
    { updatePipeline: true },
  );
  for (const booking of await findUnopenedRefunds({ trip: trip._id })) {
    await openCancellationRefund(booking);
  }
  await Trip.updateOne({ _id: trip._id }, { reservations: [] });
};

const findUnopenedRefunds = (filter = {}) =>
  Booking.find({
    ...filter,
    status: 'cancelled',
    refundAmount: trusted({ $gt: 0 }),
    refundOpened: trusted({ $ne: true }),
  }).limit(1000);

// Finishes whatever a crash or a closed browser left behind. `settle` checks open payments.
const sweepBookings = async (settle) => {
  const overdue = await Booking.find({
    status: trusted({ $in: UNPAID }),
    heldUntil: trusted({ $lte: new Date() }),
  }).limit(200);
  for (const booking of overdue) {
    try {
      if (booking.totalPrice === 0) {
        // A free trip only gets here when the server stopped halfway through confirming it.
        await confirmBooking(booking._id);
      }
      // Ask the gateway before giving up on someone who may have paid in the last second.
      const lastStatus = booking.status === 'payment_pending' ? await settle(booking) : null;
      await expireBooking(booking, ['failed', 'cancelled'].includes(lastStatus) ? 'failed' : 'expired');
    } catch (error) {
      logger.error('Could not expire a booking', { booking: booking.id, error });
    }
  }

  for (const booking of await findUnopenedRefunds()) await openCancellationRefund(booking);

  const halfCancelled = await Trip.find({ status: 'cancelled', 'reservations.0': trusted({ $exists: true }) })
    .select('_id')
    .limit(50);
  for (const trip of halfCancelled) await cancelTrip(trip._id);
  return overdue.length;
};

module.exports = {
  isReserved, createBooking, startPayment, confirmBooking, expireBooking, cancelBooking, cancelTrip,
  quoteRefund, canManage, sweepBookings,
};
