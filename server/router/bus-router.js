const express = require('express');
const router = express.Router();
const busController = require('../controller/bus-controller');
const { requireAdmin } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { busSchema } = require('../validators/bus-validator');

// Anyone can list buses
router.get('/', asyncHandler(busController.getAllBuses));

// Only admins can change buses
router.post('/', requireAdmin, validate(busSchema), asyncHandler(busController.addBus));
router.put('/:id', requireAdmin, validate(busSchema), asyncHandler(busController.updateBus));
router.delete('/:id', requireAdmin, asyncHandler(busController.deleteBus));

module.exports = router;
