import mongoose, {model, Schema} from "mongoose";

const memberSchema = new Schema({
    displayName: {type: String, required: true, trim: true, maxlength: 100},
    archived: {type: Boolean, default: false},
});

const expenseSplitSchema = new Schema({
    participantId: {type: Schema.Types.ObjectId, required: true},
    sharePaise: {type: Number, required: true, min: 0, validate: Number.isSafeInteger},
}, {_id: false});

const expenseSchema = new Schema({
    description: {type: String, required: true, trim: true},
    amountPaise: {type: Number, required: true, min: 1, validate: Number.isSafeInteger},
    payerParticipantId: {type: Schema.Types.ObjectId, required: true},
    splits: {type: [expenseSplitSchema], required: true},
    splitType: {type: String, enum: ["equal", "exact"]},
    revision: Number,
    createdAt: Date,
});

const settlementSchema = new Schema({
    fromParticipantId: {type: Schema.Types.ObjectId, required: true},
    toParticipantId: {type: Schema.Types.ObjectId, required: true},
    amountPaise: {type: Number, required: true, min: 1, validate: Number.isSafeInteger},
    createdAt: {type: Date, required: true},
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
    expenses: {type: [expenseSchema], default: undefined},
    settlements: {type: [settlementSchema], default: undefined},
}, {
    timestamps: true
})

export const Group = mongoose.models.Group || model("Group", groupSchema)
