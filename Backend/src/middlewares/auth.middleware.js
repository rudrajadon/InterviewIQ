const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")



async function authUser(req, res, next) {

    const token = req.cookies.token

    if (!token) {
        return res.status(401).json({
            message: "Token not provided."
        })
    }

    const isTokenBlacklisted = await tokenBlacklistModel.findOne({
        token
    })

    if (isTokenBlacklisted) {
        return res.status(401).json({
            message: "token is invalid"
        })
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        req.user = decoded

        next()

    } catch (err) {

        return res.status(401).json({
            message: "Invalid token."
        })
    }

}


/**
 * @description Like authUser, but never rejects: sets req.user to the decoded
 * token when the session is valid, otherwise to null. Used by get-me so a
 * signed-out visitor gets a normal 200 instead of a 401 in the console.
 */
async function optionalAuthUser(req, res, next) {
    req.user = null
    const token = req.cookies.token
    if (!token) return next()

    try {
        const isTokenBlacklisted = await tokenBlacklistModel.findOne({ token })
        if (!isTokenBlacklisted) {
            req.user = jwt.verify(token, process.env.JWT_SECRET)
        }
    } catch (err) {
        req.user = null
    }
    next()
}


module.exports = { authUser, optionalAuthUser }