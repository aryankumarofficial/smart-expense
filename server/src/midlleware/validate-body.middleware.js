export function validateBody(schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                error: "Invalid Request Body",
                details: result.error.issues.map(({path, message}) => ({
                    field: path.join('.'),
                    message,
                })),
            })
        }
        res.locals.body = result.data;
        return next();
    }
}