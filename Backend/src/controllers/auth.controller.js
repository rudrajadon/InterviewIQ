const crypto = require("crypto")
const userModel = require("../models/user.model")
const authCodeModel = require("../models/authCode.model")
const tokenBlacklistModel = require("../models/blacklist.model")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const { sendCodeEmail } = require("../services/mail.service")

const SESSION_DAYS = 7
const CODE_MINUTES = 15
const MAX_CODE_ATTEMPTS = 5
const RESEND_COOLDOWN_MS = 60 * 1000
const MAX_SENDS_PER_HOUR = 5
const MAX_FAILED_LOGINS = 8
const LOCK_MINUTES = 15

const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL),
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000
}

/* compare emails without caring about case, so old mixed-case accounts still match */
const CASE_INSENSITIVE = { locale: "en", strength: 2 }

class HttpError extends Error {
    constructor(status, message, extra = {}) {
        super(message)
        this.status = status
        this.extra = extra
    }
}

// ── Input checks ─────────────────────────────────────────────────────────────
// Everything from the body is forced to a string first, so a JSON object such
// as { "$ne": null } can never reach a Mongo query.

const str = (v) => (typeof v === "string" ? v : "")

function cleanEmail(value) {
    const email = str(value).trim().toLowerCase()
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        throw new HttpError(400, "Please enter a valid email address.")
    }
    return email
}

function cleanUsername(value) {
    const username = str(value).trim()
    if (!/^[a-zA-Z0-9_.]{3,30}$/.test(username)) {
        throw new HttpError(400, "Username must be 3 to 30 characters: letters, numbers, dots or underscores.")
    }
    return username
}

function cleanNewPassword(value) {
    const password = str(value)
    if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.")
    if (password.length > 72) throw new HttpError(400, "Password must be 72 characters or fewer.")
    if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
        throw new HttpError(400, "Password must include at least one letter and one number.")
    }
    return password
}

function cleanCode(value) {
    const code = str(value).replace(/\s/g, "")
    if (!/^\d{6}$/.test(code)) throw new HttpError(400, "Enter the 6-digit code from the email.")
    return code
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function secret() {
    if (!process.env.JWT_SECRET) throw new HttpError(500, "Server is missing JWT_SECRET.")
    return process.env.JWT_SECRET
}

let DUMMY_HASH = null
const dummyHash = () => (DUMMY_HASH ||= bcrypt.hashSync("no-account-has-this-password", 12))

const findByEmail = (email) => userModel.findOne({ email }).collation(CASE_INSENSITIVE)

const publicUser = (user) => ({ id: user._id, username: user.username, email: user.email })

function startSession(res, user) {
    const token = jwt.sign(
        { id: user._id, username: user.username, v: user.tokenVersion || 0 },
        secret(),
        { expiresIn: `${SESSION_DAYS}d` }
    )
    res.cookie("token", token, cookieOptions)
}

function hashCode(userId, purpose, code) {
    return crypto.createHmac("sha256", secret()).update(`${purpose}:${userId}:${code}`).digest("hex")
}

/**
 * Makes a fresh code for this user and purpose and emails it. Respects a
 * one-minute cooldown and an hourly cap so the endpoint can't be used to spam
 * someone's inbox.
 */
async function issueCode(user, purpose) {
    const now = Date.now()
    const existing = await authCodeModel.findOne({ user: user._id, purpose })
    const recent = (existing?.sentAt || []).filter((d) => now - d.getTime() < 60 * 60 * 1000)
    const last = recent[ recent.length - 1 ]

    if (last && now - last.getTime() < RESEND_COOLDOWN_MS) {
        const wait = Math.ceil((RESEND_COOLDOWN_MS - (now - last.getTime())) / 1000)
        throw new HttpError(429, `Please wait ${wait} seconds before asking for another code.`, { retryAfter: wait })
    }
    if (recent.length >= MAX_SENDS_PER_HOUR) {
        throw new HttpError(429, "Too many codes asked for. Please try again in an hour.")
    }

    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0")

    await sendCodeEmail({ to: user.email, purpose, code, username: user.username, minutes: CODE_MINUTES })

    await authCodeModel.findOneAndUpdate(
        { user: user._id, purpose },
        {
            codeHash: hashCode(user._id, purpose, code),
            attempts: 0,
            sentAt: [ ...recent, new Date(now) ],
            expiresAt: new Date(now + CODE_MINUTES * 60 * 1000)
        },
        { upsert: true, setDefaultsOnInsert: true }
    )
}

/** Checks a code and throws a friendly error if it's wrong. Consumes it on success. */
async function consumeCode(user, purpose, code) {
    const record = await authCodeModel.findOne({ user: user._id, purpose })
    if (!record || record.expiresAt.getTime() < Date.now()) {
        throw new HttpError(400, "That code has expired. Ask for a new one.")
    }
    if (record.attempts >= MAX_CODE_ATTEMPTS) {
        throw new HttpError(429, "Too many wrong tries. Ask for a new code.")
    }

    const expected = Buffer.from(record.codeHash, "hex")
    const given = Buffer.from(hashCode(user._id, purpose, code), "hex")
    if (!crypto.timingSafeEqual(expected, given)) {
        record.attempts += 1
        await record.save()
        const left = MAX_CODE_ATTEMPTS - record.attempts
        throw new HttpError(400, left > 0
            ? `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.`
            : "Too many wrong tries. Ask for a new code.")
    }

    await authCodeModel.deleteOne({ _id: record._id })
}

/** Wraps a handler so HttpErrors become clean JSON responses. */
const handle = (fn) => async (req, res, next) => {
    try {
        await fn(req, res)
    } catch (err) {
        if (err instanceof HttpError || (err.status && err.status < 600)) {
            return res.status(err.status).json({ message: err.message, ...(err.extra || {}) })
        }
        next(err)
    }
}

// ── Controllers ──────────────────────────────────────────────────────────────

/**
 * @name registerUserController
 * @description create an unverified account and email a 6-digit code. No session yet.
 * @access Public
 */
const registerUserController = handle(async (req, res) => {
    const username = cleanUsername(req.body?.username)
    const email = cleanEmail(req.body?.email)
    const password = cleanNewPassword(req.body?.password)

    const usernameOwner = await userModel.findOne({ username }).collation(CASE_INSENSITIVE)
    const emailOwner = await findByEmail(email)

    if (emailOwner) {
        // Never overwrite an existing account from the sign-up form, confirmed or
        // not. If it's really yours, log in or reset the password (which proves
        // you own the inbox).
        throw new HttpError(400, emailOwner.emailVerified
            ? "An account with this email already exists. Log in instead."
            : "This email already has an account that isn't confirmed yet. Log in to confirm it, or reset your password.")
    }
    if (usernameOwner) {
        throw new HttpError(400, "That username is taken. Try another one.")
    }

    const hash = await bcrypt.hash(password, 12)
    const user = await userModel.create({ username, email, password: hash })

    try {
        await issueCode(user, "verify")
    } catch (err) {
        // if the email can't go out, don't leave a half-made account behind
        await userModel.deleteOne({ _id: user._id })
        throw err
    }

    res.status(201).json({
        message: "Check your inbox for a 6-digit code.",
        needsVerification: true,
        email: user.email
    })
})


/**
 * @name verifyEmailController
 * @description confirm the 6-digit code from the sign-up email and start a session
 * @access Public
 */
const verifyEmailController = handle(async (req, res) => {
    const email = cleanEmail(req.body?.email)
    const code = cleanCode(req.body?.code)

    const user = await findByEmail(email)
    if (!user) throw new HttpError(400, "That code has expired. Ask for a new one.")
    if (user.emailVerified) throw new HttpError(400, "This email is already confirmed. Log in instead.")

    await consumeCode(user, "verify", code)

    user.emailVerified = true
    user.failedLogins = 0
    user.lockedUntil = null
    await user.save()

    startSession(res, user)
    res.status(200).json({ message: "Email confirmed.", user: publicUser(user) })
})


/**
 * @name resendCodeController
 * @description send a fresh verification or reset code. Always answers the same
 * way so it can't be used to find out which emails have accounts.
 * @access Public
 */
const resendCodeController = handle(async (req, res) => {
    const email = cleanEmail(req.body?.email)
    const purpose = req.body?.purpose === "reset" ? "reset" : "verify"

    const user = await findByEmail(email)
    const eligible = user && (purpose === "reset" ? true : !user.emailVerified)
    if (eligible) await issueCode(user, purpose)

    res.status(200).json({ message: "If that email has an account, a new code is on its way." })
})


/**
 * @name loginUserController
 * @description login with email and password. Unconfirmed accounts get a code instead of a session.
 * @access Public
 */
const loginUserController = handle(async (req, res) => {
    const email = cleanEmail(req.body?.email)
    const password = str(req.body?.password)
    if (!password) throw new HttpError(400, "Please enter your password.")

    const user = await findByEmail(email)

    if (!user) {
        // spend the same time as a real check so response timing doesn't reveal accounts
        await bcrypt.compare(password, dummyHash())
        throw new HttpError(400, "Invalid email or password.")
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
        const minutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000)
        throw new HttpError(429, `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}, or reset your password.`)
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
        user.failedLogins = (user.failedLogins || 0) + 1
        if (user.failedLogins >= MAX_FAILED_LOGINS) {
            user.failedLogins = 0
            user.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000)
        }
        await user.save()
        throw new HttpError(400, "Invalid email or password.")
    }

    user.failedLogins = 0
    user.lockedUntil = null
    await user.save()

    if (!user.emailVerified) {
        // Right password, but the inbox was never confirmed. Send a code (unless
        // one went out in the last minute) and ask for it before signing in.
        try {
            await issueCode(user, "verify")
        } catch (err) {
            if (err.status !== 429) throw err
        }
        return res.status(403).json({
            message: "Confirm your email to finish signing in. We sent a 6-digit code to your inbox.",
            needsVerification: true,
            email: user.email
        })
    }

    startSession(res, user)
    res.status(200).json({ message: "Logged in.", user: publicUser(user) })
})


/**
 * @name forgotPasswordController
 * @description email a reset code. Answers the same whether or not the account exists.
 * @access Public
 */
const forgotPasswordController = handle(async (req, res) => {
    const email = cleanEmail(req.body?.email)
    const user = await findByEmail(email)

    if (user) {
        try {
            await issueCode(user, "reset")
        } catch (err) {
            // A cooldown only means a code just went out; answer as usual so the
            // reply never hints at whether the account exists.
            if (err.status !== 429) throw err
        }
    }

    res.status(200).json({ message: "If that email has an account, a reset code is on its way.", email })
})


/**
 * @name resetPasswordController
 * @description check the reset code, set the new password, sign out every other device, start a session
 * @access Public
 */
const resetPasswordController = handle(async (req, res) => {
    const email = cleanEmail(req.body?.email)
    const code = cleanCode(req.body?.code)
    const password = cleanNewPassword(req.body?.password)

    const user = await findByEmail(email)
    if (!user) throw new HttpError(400, "That code has expired. Ask for a new one.")

    await consumeCode(user, "reset", code)

    user.password = await bcrypt.hash(password, 12)
    user.emailVerified = true // they just proved they own the inbox
    user.tokenVersion = (user.tokenVersion || 0) + 1
    user.failedLogins = 0
    user.lockedUntil = null
    await user.save()

    startSession(res, user)
    res.status(200).json({ message: "Password updated.", user: publicUser(user) })
})


/**
 * @name logoutUserController
 * @description clear token from user cookie and add the token in blacklist
 * @access public
 */
async function logoutUserController(req, res) {
    const token = req.cookies.token

    if (typeof token === "string" && token) {
        await tokenBlacklistModel.create({ token })
    }

    res.clearCookie("token", { ...cookieOptions, maxAge: undefined })

    res.status(200).json({
        message: "User logged out successfully"
    })
}

/**
 * @name getMeController
 * @description get the current logged in user details, or user: null when signed out.
 * @access public
 */
async function getMeController(req, res) {

    const user = req.user ? await userModel.findById(req.user.id) : null

    if (!user) {
        return res.status(200).json({
            message: "Not signed in",
            user: null
        })
    }

    res.status(200).json({
        message: "User details fetched successfully",
        user: publicUser(user)
    })

}



module.exports = {
    registerUserController,
    verifyEmailController,
    resendCodeController,
    loginUserController,
    forgotPasswordController,
    resetPasswordController,
    logoutUserController,
    getMeController
}
