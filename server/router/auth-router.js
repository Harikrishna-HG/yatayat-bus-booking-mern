const express = require('express');
const router = express.Router();
const authControllers = require('../controller/auth-controller');
const { requireAuth } = require('../middlewares/auth-middleware');
const validate = require('../middlewares/validate-middleware');
const asyncHandler = require('../utils/async-handler');
const schemas = require('../validators/auth-validator');

router.get('/', authControllers.home);
router.get('/me', asyncHandler(authControllers.me));
router.post('/register', validate(schemas.signupSchema), asyncHandler(authControllers.register));
router.post('/login', validate(schemas.loginSchema), asyncHandler(authControllers.login));
router.post('/logout', authControllers.logout);
router.post('/forgot-password', validate(schemas.forgotSchema), authControllers.forgotPassword);
router.post('/reset-password', validate(schemas.resetSchema), asyncHandler(authControllers.resetPassword));
router.post('/verify-email', validate(schemas.verifyEmailSchema), asyncHandler(authControllers.verifyEmail));

// Everything below needs a logged-in user
router.use(requireAuth);

router.post('/verify-email/send', asyncHandler(authControllers.sendVerification));
router.put('/profile', validate(schemas.profileSchema), asyncHandler(authControllers.updateProfile));
router.post('/password', validate(schemas.passwordSchema), asyncHandler(authControllers.changePassword));
router.post('/logout-all', asyncHandler(authControllers.logoutEverywhere));
router.post('/mfa/start', validate(schemas.mfaStartSchema), asyncHandler(authControllers.startMfa));
router.post('/mfa', validate(schemas.mfaSchema), asyncHandler(authControllers.setMfa));

module.exports = router;
