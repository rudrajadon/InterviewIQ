// Vercel serverless entry: the whole Express API runs as one function.
let app
let loadError = null
try {
    app = require("../Backend/src/app")
} catch (err) {
    loadError = err
    console.error("Failed to load the API", err)
}

module.exports = (req, res) => {
    if (loadError) {
        res.statusCode = 500
        res.setHeader("content-type", "application/json")
        return res.end(JSON.stringify({ message: "The API failed to start. Check the function logs." }))
    }
    return app(req, res)
}
