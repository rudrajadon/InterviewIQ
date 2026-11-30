const mongoose = require("mongoose")

let connection = null

/* connects once and reuses the connection (serverless functions keep it between requests) */
async function connectToDB() {
    if (mongoose.connection.readyState === 1) return mongoose.connection
    if (!connection) {
        connection = mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
            .then((m) => {
                console.log("Connected to Database")
                return m.connection
            })
            .catch((err) => {
                connection = null
                throw err
            })
    }
    return connection
}

module.exports = connectToDB
