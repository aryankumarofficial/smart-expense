import {registerUser} from "../services/auth.service.js";

export async function register(_req, res, next) {
    try {
        const user = await registerUser(res.locals.body);
        return res.status(201).json({data: user})
    } catch (err) {
        if (err?.code === 11000) {
            return res.status(409).json({
                error: "Email is already registered"
            })
        }
        return next(err);
    }
}