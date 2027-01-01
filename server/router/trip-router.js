const express = require('express');
const router = express.Router();
const trips = require('../controller/trip-controller');
const { requireStaff } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { tripSchema, tripUpdateSchema } = require('../validators/booking-validator');

router.get('/', asyncHandler(trips.searchTrips));
router.get('/:id', asyncHandler(trips.getTrip));

// Admins can change any trip, bus company staff only their own
router.post('/', requireStaff, validate(tripSchema), asyncHandler(trips.addTrip));
router.put('/:id', requireStaff, validate(tripUpdateSchema), asyncHandler(trips.editTrip));
router.post('/:id/cancel', requireStaff, asyncHandler(trips.removeTrip));

module.exports = router;
