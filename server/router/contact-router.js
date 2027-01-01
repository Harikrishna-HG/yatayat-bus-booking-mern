const express = require('express');
const router = express.Router();
const { contactForm, listContacts } = require('../controller/contact-controller');
const { requireAdmin } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { contactSchema } = require('../validators/contact-validator');

router.post('/contact', validate(contactSchema), asyncHandler(contactForm));

// Messages contain personal details, so only admins can read them
router.get('/contact', requireAdmin, asyncHandler(listContacts));

module.exports = router;
