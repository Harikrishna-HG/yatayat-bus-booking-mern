const express = require('express');
const router = express.Router();
const { listMethods, verifyPayment } = require('../controller/payment-controller');
const { requireAuth } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { verifyPaymentSchema } = require('../validators/payment-validator');

router.get('/methods', asyncHandler(listMethods));
router.post('/verify', requireAuth, validate(verifyPaymentSchema), asyncHandler(verifyPayment));

module.exports = router;
