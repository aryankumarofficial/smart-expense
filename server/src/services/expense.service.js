import {Types} from "mongoose";
import {Group} from "../models/group.js";
import {splitEqual} from "./split-equal.js";

export async function addGroupExpense(groupId, ownerId, input) {
    const {description, amountPaise, payerParticipantId, participantIds} = input;
    const expense = {
        _id: new Types.ObjectId(),
        description,
        amountPaise,
        payerParticipantId,
        splits: splitEqual(amountPaise, participantIds),
    };
    const ownedGroup = {_id: groupId, ownerId};
    const requiredMembers = [...new Set([payerParticipantId, ...participantIds])];
    const result = await Group.updateOne(
        {...ownedGroup, "members._id": {$all: requiredMembers}},
        {$push: {expenses: expense}},
        {runValidators: true},
    ).exec();

    if (result.matchedCount) return {status: "created", expense: toPublicExpense(expense)};

    const groupExists = await Group.exists(ownedGroup).exec();
    return {status: groupExists ? "invalidParticipants" : "notFound"};
}

export async function listGroupExpenses(groupId, ownerId) {
    const group = await Group.findOne({_id: groupId, ownerId})
        .select("expenses")
        .lean()
        .exec();

    return group ? (group.expenses ?? []).map(toPublicExpense) : null;
}

function toPublicExpense({_id, description, amountPaise, payerParticipantId, splits}) {
    return {
        id: String(_id),
        description,
        amountPaise,
        payerParticipantId: String(payerParticipantId),
        splits: splits.map(({participantId, sharePaise}) => ({participantId: String(participantId), sharePaise})),
    };
}
