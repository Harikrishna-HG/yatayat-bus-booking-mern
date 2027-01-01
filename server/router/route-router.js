const express = require('express');
const router = express.Router();
const { listRoutes, addRoute, deleteRoute } = require('../controller/route-controller');
const { requireAdmin } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { routeSchema } = require('../validators/booking-validator');

router.get('/', asyncHandler(listRoutes));
router.post('/', requireAdmin, validate(routeSchema), asyncHandler(addRoute));
router.delete('/:id', requireAdmin, asyncHandler(deleteRoute));

module.exports = router;
