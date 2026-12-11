import mongoose, {model, Schema} from "mongoose";

const memberSchema = new Schema({
    displayName: {type: String, required: true, trim: true, maxlength: 100},
});

const groupSchema = new Schema({
    name: {
        type: String,
        required: [true, "Group name is required"],
        trim: true,
        maxlength: [100, "Group name must be 100 characters or fewer"]
    },
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    members: {type: [memberSchema], default: undefined},
}, {
    timestamps: true
})

export const Group = mongoose.models.Group || model("Group", groupSchema)
