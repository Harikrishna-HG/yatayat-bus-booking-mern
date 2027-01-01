const express = require('express');
const router = express.Router();
const {home, register, login}= require("../controller/auth-controller")
const authControllers = require("../controller/auth-controller");
const validate = require("../middlewares/validate-middleware");
const authLimiter = require("../middlewares/rate-limit-middleware");
const { signupSchema, loginSchema } = require("../validators/auth-validator");


router.route("/").get(authControllers.home);

router.route("/register")
.post(authLimiter, validate(signupSchema),authControllers.register);

router.route("/login").post(authLimiter, validate(loginSchema), authControllers.login);



module.exports = router;