const express = require('express');
const router = express.Router();
const { getStats } = require('../controller/admin-controller');
const { listAllBookings } = require('../controller/booking-controller');
const { listTrips, getTripBookings } = require('../controller/trip-controller');
const { requireAdmin } = require('../middlewares/auth-middleware');
const asyncHandler = require('../utils/async-handler');

// Every route in this file is for admins only
router.use(requireAdmin);

router.get('/stats', asyncHandler(getStats));
router.get('/bookings', asyncHandler(listAllBookings));
router.get('/trips', asyncHandler(listTrips));
router.get('/trips/:id', asyncHandler(getTripBookings));

module.exports = router;
