const express = require('express');
const router = express.Router();
const { searchTrips, getTrip, addTrip, removeTrip } = require('../controller/trip-controller');
const { requireAdmin } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { tripSchema } = require('../validators/booking-validator');

router.get('/', asyncHandler(searchTrips));
router.get('/:id', asyncHandler(getTrip));
router.post('/', requireAdmin, validate(tripSchema), asyncHandler(addTrip));
router.post('/:id/cancel', requireAdmin, asyncHandler(removeTrip));

module.exports = router;
