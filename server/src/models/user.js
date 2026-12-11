import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true,
        maxLength: [100, "Name must be 100 characters or fewer."]
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        trim: true,
        lowercase: true,
        maxLength: [254, "Email must be 254 characters or fewer"]
    },
    passwordHash: {
        type: String,
        required: [true, "Password is required"],
        select: false
    }
}, {timestamps: true});

userSchema.index({email: 1}, {unique: true});

export const User = mongoose.models.User || mongoose.model("User", userSchema);