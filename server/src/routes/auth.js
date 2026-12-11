import {z} from "zod";
import {Router} from "express";
import {validateBody} from "../midlleware/validate-body.middleware.js";
import {register} from "../controllers/auth.controller.js";

const registerSchema = z.strictObject({
    name: z.string().min(1).max(100),
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    password: z.string().min(6).max(128)
})

const router = Router();

router.post("/register", validateBody(registerSchema), register);

export default router;