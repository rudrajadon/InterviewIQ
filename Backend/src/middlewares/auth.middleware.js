const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")
const userModel = require("../models/user.model")


/**
 * Resolves the session cookie to a user, or null. A session only counts when
 * the token is signed by us, not logged out, belongs to a user who still
 * exists, whose email is confirmed, and was issued after their last password
 * reset (tokenVersion).
 */
async function sessionUser(req) {
    const token = req.cookies?.token
    if (typeof token !== "string" || !token) return null

    let decoded
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ "HS256" ] })
    } catch {
        return null
    }

    if (await tokenBlacklistModel.exists({ token })) return null

    const user = await userModel.findById(decoded.id).select("username email emailVerified tokenVersion")
    if (!user || !user.emailVerified) return null
    if ((decoded.v || 0) !== (user.tokenVersion || 0)) return null

    return { id: String(user._id), username: user.username, email: user.email }
}


async function authUser(req, res, next) {
    try {
        req.user = await sessionUser(req)
    } catch (err) {
        return next(err)
    }

    if (!req.user) {
        return res.status(401).json({
            message: "Please log in to continue."
        })
    }

    next()
}


/**
 * @description Like authUser, but never rejects: sets req.user to the session
 * user when the session is valid, otherwise to null. Used by get-me so a
 * signed-out visitor gets a normal 200 instead of a 401 in the console.
 */
async function optionalAuthUser(req, res, next) {
    try {
        req.user = await sessionUser(req)
    } catch {
        req.user = null
    }
    next()
}


module.exports = { authUser, optionalAuthUser }
