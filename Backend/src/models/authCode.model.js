const mongoose = require("mongoose")

/**
 * One-time 6-digit codes sent by email, for verifying a new account and for
 * resetting a password. Only a keyed hash of the code is stored. Mongo deletes
 * each document on its own once expiresAt passes.
 */
const authCodeSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true
    },

    purpose: {
        type: String,
        enum: [ "verify", "reset" ],
        required: true
    },

    codeHash: {
        type: String,
        required: true
    },

    /* wrong guesses for this code; it is thrown away after MAX_CODE_ATTEMPTS */
    attempts: {
        type: Number,
        default: 0
    },

    /* when each code was emailed, used for the resend cooldown and hourly cap */
    sentAt: {
        type: [ Date ],
        default: []
    },

    expiresAt: {
        type: Date,
        required: true
    }
})

authCodeSchema.index({ user: 1, purpose: 1 }, { unique: true })
authCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const authCodeModel = mongoose.model("authCodes", authCodeSchema)

module.exports = authCodeModel
