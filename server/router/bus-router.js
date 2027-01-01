const express = require('express');
const router = express.Router();
const busController = require('../controller/bus-controller');
const { requireStaff } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { busSchema } = require('../validators/bus-validator');

// Anyone can look at buses
router.get('/', asyncHandler(busController.getAllBuses));
router.get('/:id', asyncHandler(busController.getBus));
router.get('/:id/reviews', asyncHandler(busController.getBusReviews));

// Admins can change any bus, bus company staff only their own
router.post('/', requireStaff, validate(busSchema), asyncHandler(busController.addBus));
router.put('/:id', requireStaff, validate(busSchema), asyncHandler(busController.updateBus));
router.delete('/:id', requireStaff, asyncHandler(busController.deleteBus));

module.exports = router;
