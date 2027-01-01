const Booking = require('../models/booking-model');
const Bus = require('../models/bus-model');
const Review = require('../models/review-model');
const HttpError = require('../utils/http-error');

const DUPLICATE_KEY = 11000;

// Counted again from the reviews every time, so the average cannot drift.
const refreshRating = async (busId) => {
  const [result] = await Review.aggregate([
    { $match: { bus: busId, hidden: false } },
    { $group: { _id: null, rating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Bus.updateOne(
    { _id: busId },
    { rating: Math.round((result?.rating ?? 0) * 10) / 10, ratingCount: result?.count ?? 0 },
  );
};

const addReview = async (bookingId, user, { rating, comment }) => {
  const booking = await Booking.findOne({ _id: bookingId, user: user._id });
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.status !== 'confirmed') throw new HttpError(409, 'Only completed trips can be reviewed');
  if ((booking.arrivalAt ?? booking.departureAt) > new Date()) {
    throw new HttpError(409, 'You can review this trip after it has finished');
  }
  try {
    const review = await Review.create({
      booking: booking._id, user: user._id, bus: booking.bus, operator: booking.operator, rating, comment,
    });
    await Booking.updateOne({ _id: booking._id }, { reviewed: true });
    await refreshRating(booking.bus);
    return review;
  } catch (error) {
    if (error.code === DUPLICATE_KEY) throw new HttpError(409, 'You have already reviewed this trip');
    throw error;
  }
};

const setReviewHidden = async (id, hidden) => {
  const review = await Review.findByIdAndUpdate(id, { hidden }, { returnDocument: 'after' });
  if (!review) throw new HttpError(404, 'Review not found');
  await refreshRating(review.bus);
  return review;
};

module.exports = { addReview, setReviewHidden };
