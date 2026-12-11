import {authenticateUser, registerUser} from "../services/auth.service.js";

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

export async function login(req, res, next) {
    try {
        const user = await authenticateUser(res.locals.body);
        if (!user) {
            return res.status(401).json({
                error: "Invalid Email and Password"
            })
        }

        req.session.regenerate((err) => {
            if (err) return next(err);
            req.session.userId = user.id;
            req.session.save((saveErr) => {
                if (saveErr) return next(saveErr);
                return res.json({data: user})
            });
        });
    } catch (err) {
        console.log("err", err)
        return next(err);
    }
}