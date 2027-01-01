const express = require('express');
const router = express.Router();
const authControllers = require('../controller/auth-controller');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const { signupSchema, loginSchema } = require('../validators/auth-validator');

router.get('/', authControllers.home);
router.get('/me', asyncHandler(authControllers.me));
router.post('/register', validate(signupSchema), asyncHandler(authControllers.register));
router.post('/login', validate(loginSchema), asyncHandler(authControllers.login));
router.post('/logout', authControllers.logout);

module.exports = router;
