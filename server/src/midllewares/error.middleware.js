/** @type {import("express").ErrorRequestHandler} */
export async function errorMiddleware(err, req, res, next) {
    if (res.headersSent) return next(err);

    if (err.type === "entity.parse.failed") {
        return res.status(400).send({error: "Invalid JSON"})
    }
    if (err.type === "entity.too.large") {
        return res.status(413).send({error: "Request body is too large"})
    }

    if (err.name === "ValidationError") {
        return res.status(400).send({error: "Invalid group Data"})
    }

    console.error("API request failed: ", err.name);
    return res.status(500).json({error: "Internal Server Error"})
}