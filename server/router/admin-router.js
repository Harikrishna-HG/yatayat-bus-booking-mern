const express = require('express');
const router = express.Router();
const { getStats } = require('../controller/admin-controller');
const { requireAdmin } = require('../middlewares/auth-middleware');
const asyncHandler = require('../utils/async-handler');

// Every route in this file is for admins only
router.use(requireAdmin);

router.get('/stats', asyncHandler(getStats));

module.exports = router;
