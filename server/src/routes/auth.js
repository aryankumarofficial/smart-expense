import {z} from "zod";
import {Router} from "express";
import {validateBody} from "../midlleware/validate-body.middleware.js";
import {currentUser, login, logout, register} from "../controllers/auth.controller.js";
import {requireAuth} from "../midlleware/require-auth.js";

const registerSchema = z.strictObject({
    name: z.string().min(1).max(100),
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    password: z.string().min(6).max(128)
})

const loginSchema = z.strictObject({
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    password: z.string().min(6).max(128)
})

const router = Router();

router.post("/register", validateBody(registerSchema), register);
router.post("/login", validateBody(loginSchema), login);
router.get("/me", requireAuth, currentUser);
router.post("/logout", logout);

export default router;
