const { Router } = require('express')
const authController = require("../controllers/auth.controller")
const authMiddleware = require("../middlewares/auth.middleware")

const authRouter = Router()

/**
 * @route POST /api/auth/register
 * @description Create an unconfirmed account and email a 6-digit code
 * @access Public
 */
authRouter.post("/register", authController.registerUserController)


/**
 * @route POST /api/auth/verify-email
 * @description Confirm the emailed code ({ email, code }) and start a session
 * @access Public
 */
authRouter.post("/verify-email", authController.verifyEmailController)


/**
 * @route POST /api/auth/resend-code
 * @description Send a fresh code ({ email, purpose: "verify" | "reset" })
 * @access Public
 */
authRouter.post("/resend-code", authController.resendCodeController)


/**
 * @route POST /api/auth/login
 * @description login user with email and password (403 + needsVerification when the email isn't confirmed)
 * @access Public
 */
authRouter.post("/login", authController.loginUserController)


/**
 * @route POST /api/auth/forgot-password
 * @description Email a password reset code ({ email })
 * @access Public
 */
authRouter.post("/forgot-password", authController.forgotPasswordController)


/**
 * @route POST /api/auth/reset-password
 * @description Set a new password with the emailed code ({ email, code, password }) and start a session
 * @access Public
 */
authRouter.post("/reset-password", authController.resetPasswordController)


/**
 * @route POST /api/auth/logout
 * @description clear token from user cookie and add the token in blacklist
 * @access public
 */
authRouter.post("/logout", authController.logoutUserController)


/**
 * @route GET /api/auth/get-me
 * @description get the current logged in user details ({ user: null } when signed out)
 * @access public
 */
authRouter.get("/get-me", authMiddleware.optionalAuthUser, authController.getMeController)


module.exports = authRouter
