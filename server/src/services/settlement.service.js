import {Types} from "mongoose";
import {Group} from "../models/group.js";
import {calculateBalances} from "./calculate-balances.js";

export async function addGroupSettlement(groupId, ownerId, {fromParticipantId, toParticipantId, amountPaise}) {
    const settlement = {
        _id: new Types.ObjectId(),
        fromParticipantId,
        toParticipantId,
        amountPaise,
        createdAt: new Date(),
    };
    const ownedGroup = {_id: groupId, ownerId};
    const result = await Group.updateOne(
        {...ownedGroup, "members._id": {$all: [fromParticipantId, toParticipantId]}},
        {$push: {settlements: settlement}},
        {runValidators: true},
    ).exec();

    if (result.matchedCount) return {status: "saved", settlement: toPublicSettlement(settlement)};

    const groupExists = await Group.exists(ownedGroup).exec();
    return {status: groupExists ? "invalidParticipants" : "notFound"};
}

export async function listGroupSettlements(groupId, ownerId) {
    const group = await Group.findOne({_id: groupId, ownerId})
        .select("settlements")
        .lean()
        .exec();
    return group ? (group.settlements ?? []).map(toPublicSettlement) : null;
}

export async function calculateGroupBalances(groupId, ownerId) {
    const group = await Group.findOne({_id: groupId, ownerId})
        .select("members expenses settlements")
        .lean()
        .exec();
    return group ? calculateBalances(group) : null;
}

function toPublicSettlement({_id, fromParticipantId, toParticipantId, amountPaise, createdAt}) {
    return {
        id: String(_id),
        fromParticipantId: String(fromParticipantId),
        toParticipantId: String(toParticipantId),
        amountPaise,
        createdAt,
    };
}
