const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const connectToDB = require("./config/database")

const app = express()

const allowedOrigins = String(process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)

app.set("trust proxy", 1)
app.use(express.json())
app.use(cookieParser())
app.use(cors({
    origin: allowedOrigins,
    credentials: true
}))

/* make sure the database is connected before any route runs (needed on serverless hosts) */
app.use(async (req, res, next) => {
    try {
        await connectToDB()
        next()
    } catch (err) {
        console.error(err)
        res.status(503).json({ message: "Database is not reachable right now. Please try again." })
    }
})

/* require all the routes here */
const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")


/* using all the routes here (also under /interviewiq when served at rudrajadon.in/interviewiq) */
for (const prefix of [ "", "/interviewiq" ]) {
    app.use(`${prefix}/api/auth`, authRouter)
    app.use(`${prefix}/api/interview`, interviewRouter)
}

/* errors thrown inside async controllers end up here instead of crashing the request */
app.use((err, req, res, next) => {
    console.error(err)
    const status = err.status || (err.name === "MulterError" ? 400 : 500)
    res.status(status).json({ message: status === 500 ? "Something went wrong. Please try again." : err.message })
})



module.exports = app
