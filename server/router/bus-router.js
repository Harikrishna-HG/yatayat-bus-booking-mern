const express = require('express');
const router = express.Router();
const busController = require('../controller/bus-controller');
const requireAdmin = require('../middlewares/auth-middleware');

// Handle GET requests to fetch all buses
router.get('/', busController.getAllBuses);

// Handle POST requests to add a new bus (admin only)
router.post('/', requireAdmin, busController.addBus);

module.exports = router;
