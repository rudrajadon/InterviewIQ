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
        res.setHeader("content-type", "text/plain")
        return res.end("API failed to start: " + String(loadError && loadError.stack || loadError).slice(0, 1500))
    }
    return app(req, res)
}
