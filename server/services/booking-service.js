const mongoose = require('mongoose');
const Booking = require('../models/booking-model');
const Trip = require('../models/trip-model');
const HttpError = require('../utils/http-error');
const { MAX_SEATS_PER_TRIP } = require('../config/booking');

// How a booking stays correct without multi-document transactions:
//   1. Save the booking as pending.
//   2. Claim every seat in one atomic update of the trip. This is where a seat can be lost.
//   3. Mark the booking as confirmed.
// A crash in between can leave seats held by a pending booking, which can be cancelled.
// It can never give one seat to two bookings.

const releaseSeats = (booking) =>
  Trip.updateOne({ _id: booking.trip }, { $pull: { reservations: { booking: booking._id } } });

const claimSeats = async (trip, booking) => {
  const result = await Trip.updateOne(
    {
      _id: trip._id,
      status: 'scheduled',
      // trusted: these operators are ours, not user input.
      departureAt: mongoose.trusted({ $gt: new Date() }),
      'reservations.seat': mongoose.trusted({ $nin: booking.seats }),
    },
    { $push: { reservations: { $each: booking.seats.map((seat) => ({ seat, booking: booking._id })) } } },
  );
  return result.modifiedCount === 1;
};

const countSeatsHeld = async (userId, tripId) => {
  const bookings = await Booking.find({
    user: userId,
    trip: tripId,
    status: mongoose.trusted({ $ne: 'cancelled' }),
  }).select('seats');
  return bookings.reduce((sum, booking) => sum + booking.seats.length, 0);
};

const createBooking = async (user, { tripId, seats, passengerName, phone }) => {
  const trip = await Trip.findById(tripId).populate('bus', 'busnumber');
  if (!trip || trip.status !== 'scheduled') throw new HttpError(404, 'This trip is not available');
  if (trip.departureAt <= new Date()) throw new HttpError(409, 'This trip has already left');
  if (seats.some((seat) => seat > trip.seats)) throw new HttpError(422, 'That seat does not exist on this bus');
  if ((await countSeatsHeld(user._id, trip._id)) + seats.length > MAX_SEATS_PER_TRIP) {
    throw new HttpError(409, `You can book at most ${MAX_SEATS_PER_TRIP} seats on a trip`);
  }

  const booking = await Booking.create({
    user: user._id,
    trip: trip._id,
    passengerName,
    phone,
    seats: [...seats].sort((a, b) => a - b),
    totalPrice: trip.price * seats.length, // never taken from the browser
    from: trip.from,
    to: trip.to,
    date: trip.date,
    time: trip.time,
    departureAt: trip.departureAt,
    busnumber: trip.bus?.busnumber ?? 'Unknown',
  });

  if (!(await claimSeats(trip, booking))) {
    await Booking.deleteOne({ _id: booking._id });
    throw new HttpError(409, 'One of these seats was just taken. Please choose again.');
  }

  const confirmed = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'pending' },
    { status: 'confirmed' },
    { returnDocument: 'after' },
  );
  if (!confirmed) {
    // The trip or booking was cancelled while the seats were being claimed.
    await releaseSeats(booking);
    throw new HttpError(409, 'This trip is no longer available');
  }
  return confirmed;
};

// The status changes first. If the seats were freed first, a crash could leave a confirmed
// booking whose seats belong to someone else. Repeating a cancellation is safe.
const cancelBooking = async (id, user) => {
  const booking = await Booking.findById(id);
  const isOwner = booking && booking.user.equals(user._id);
  // The same answer for "missing" and "not yours", so ids cannot be probed.
  if (!booking || (!isOwner && user.isAdmin !== true)) throw new HttpError(404, 'Booking not found');
  if (user.isAdmin !== true && booking.departureAt <= new Date()) {
    throw new HttpError(409, 'This trip has already left, so it cannot be cancelled');
  }

  booking.status = 'cancelled';
  await booking.save();
  await releaseSeats(booking);
  return booking;
};

const cancelTrip = async (id) => {
  // From here on no seat can be claimed, so the list of bookings to cancel is complete.
  const trip = await Trip.findByIdAndUpdate(id, { status: 'cancelled' });
  if (!trip) throw new HttpError(404, 'Trip not found');
  await Booking.updateMany({ trip: trip._id }, { status: 'cancelled' });
  await Trip.updateOne({ _id: trip._id }, { reservations: [] });
};

module.exports = { createBooking, cancelBooking, cancelTrip };
