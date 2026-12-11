import argon2 from "argon2";
import {User} from "../models/user.js";

export async function registerUser({name, email, password}) {
    const passwordHash = await argon2.hash(password, {
        type: argon2.argon2id,
        memoryCost: 19 * 1024,
        timeCost: 2,
        parallelism: 1
    });
    const user = await User.create({name, email, passwordHash});
    // Privatize password from leaks
    return toPublicUser(user);
}

function toPublicUser(user) {
    return {id: user.id, name: user.name, email: user.email}
}