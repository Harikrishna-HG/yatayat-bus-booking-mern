const express = require('express');
const router = express.Router();
const contactForm = require('../controller/contact-controller');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { contactSchema } = require('../validators/contact-validator');

router.post('/contact', validate(contactSchema), asyncHandler(contactForm));

module.exports = router;
