const express = require('express');
const router = express.Router();
const { createBooking, cancelBooking, listMyBookings } = require('../controller/booking-controller');
const { requireAuth } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { bookingSchema } = require('../validators/booking-validator');

// Every route in this file needs a logged-in user
router.use(requireAuth);

router.get('/mine', asyncHandler(listMyBookings));
router.post('/', validate(bookingSchema), asyncHandler(createBooking));
// Customers can cancel their own bookings, admins can cancel any
router.post('/:id/cancel', asyncHandler(cancelBooking));

module.exports = router;
