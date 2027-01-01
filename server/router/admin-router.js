const express = require('express');
const router = express.Router();
const admin = require('../controller/admin-controller');
const bookings = require('../controller/booking-controller');
const { listManagedBuses } = require('../controller/bus-controller');
const payments = require('../controller/payment-controller');
const { listTrips, getTripBookings } = require('../controller/trip-controller');
const { requireAdmin, requireStaff } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { operatorSchema, userUpdateSchema, settingsSchema, hideReviewSchema } = require('../validators/admin-validator');
const { closeRefundSchema, verifyTicketSchema } = require('../validators/payment-validator');

// Admins and bus company staff. Staff only reach their own company's data, through req.scope.
router.use(requireStaff);

router.get('/stats', asyncHandler(admin.getStats));
router.get('/analytics', asyncHandler(admin.getAnalytics));
router.get('/buses', asyncHandler(listManagedBuses));
router.get('/trips', asyncHandler(listTrips));
router.get('/trips/:id', asyncHandler(getTripBookings));
router.get('/bookings', asyncHandler(bookings.listAllBookings));
router.get('/bookings/:id', asyncHandler(bookings.getBookingDetails));
router.post('/bookings/:id/cash', asyncHandler(bookings.recordCash));
router.post('/tickets/verify', validate(verifyTicketSchema), asyncHandler(bookings.verifyTicket));
router.get('/payments', asyncHandler(payments.listPayments));
router.get('/refunds', asyncHandler(payments.listRefunds));
router.get('/reviews', asyncHandler(admin.listReviews));

// Everything below is for admins only
router.use(requireAdmin);

router.get('/system', asyncHandler(admin.getSystemStatus));
router.get('/users', asyncHandler(admin.listUsers));
router.put('/users/:id', validate(userUpdateSchema), asyncHandler(admin.updateUser));
router.get('/operators', asyncHandler(admin.listOperators));
router.post('/operators', validate(operatorSchema), asyncHandler(admin.addOperator));
router.put('/operators/:id', validate(operatorSchema), asyncHandler(admin.updateOperator));
router.post('/payments/:id/check', asyncHandler(payments.recheckPayment));
router.post('/refunds/:id', validate(closeRefundSchema), asyncHandler(payments.processRefund));
router.put('/reviews/:id', validate(hideReviewSchema), asyncHandler(admin.hideReview));
router.get('/settings', asyncHandler(admin.readSettings));
router.put('/settings', validate(settingsSchema), asyncHandler(admin.saveSettings));
router.get('/audit-log', asyncHandler(admin.listAuditLog));

module.exports = router;
