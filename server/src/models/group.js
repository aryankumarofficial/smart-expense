import {model, models, Schema} from "mongoose";

const groupSchema = new Schema({
    name: {
        type: String,
        required: [true, "Group name is required"],
        trim: true,
        maxlength: [100, "Group name must be 100 characters or fewer"]
    }
}, {
    timestamps: true
})

export const Group = models.Group || model("Group", groupSchema)