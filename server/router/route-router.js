const express = require('express');
const router = express.Router();
const routes = require('../controller/route-controller');
const { requireAdmin } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { routeSchema } = require('../validators/booking-validator');

router.get('/', asyncHandler(routes.listRoutes));
router.get('/popular', asyncHandler(routes.listPopularRoutes));

// Routes are shared by all bus companies, so only admins change them
router.post('/', requireAdmin, validate(routeSchema), asyncHandler(routes.addRoute));
router.put('/:id', requireAdmin, validate(routeSchema), asyncHandler(routes.updateRoute));
router.delete('/:id', requireAdmin, asyncHandler(routes.deleteRoute));

module.exports = router;
