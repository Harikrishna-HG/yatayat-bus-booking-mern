const express = require('express');
const router = express.Router();
const bookings = require('../controller/booking-controller');
const { requireAuth } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { bookingSchema, reviewSchema } = require('../validators/booking-validator');
const { payBookingSchema } = require('../validators/payment-validator');

// Every route in this file needs a logged-in user
router.use(requireAuth);

router.get('/mine', asyncHandler(bookings.listMyBookings));
router.post('/', validate(bookingSchema), asyncHandler(bookings.createBooking));
router.get('/:id', asyncHandler(bookings.getMyBooking));
router.post('/:id/pay', validate(payBookingSchema), asyncHandler(bookings.payBooking));
// Customers can cancel their own bookings, staff those of their company, admins any
router.post('/:id/cancel', asyncHandler(bookings.cancelBooking));
router.get('/:id/ticket', asyncHandler(bookings.getTicket));
router.get('/:id/ticket.pdf', asyncHandler(bookings.downloadTicket));
router.post('/:id/review', validate(reviewSchema), asyncHandler(bookings.reviewBooking));

module.exports = router;
