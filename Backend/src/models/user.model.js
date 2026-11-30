const mongoose = require("mongoose")


const userSchema = new mongoose.Schema({
    username: {
        type: String,
        unique: [ true, "username already taken" ],
        required: true,
        trim: true,
    },

    email: {
        type: String,
        unique: [ true, "Account already exists with this email address" ],
        required: true,
        trim: true,
        lowercase: true,
    },

    password: {
        type: String,
        required: true
    },

    /* set once the owner proves the inbox is theirs with a 6-digit code */
    emailVerified: {
        type: Boolean,
        default: false
    },

    /* bumped on password reset: every session token issued before it stops working */
    tokenVersion: {
        type: Number,
        default: 0
    },

    /* brute-force protection for the login form */
    failedLogins: {
        type: Number,
        default: 0
    },

    lockedUntil: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
})

const userModel = mongoose.model("users", userSchema)

module.exports = userModel
