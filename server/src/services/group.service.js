import {Types} from "mongoose";
import {Group} from "../models/group.js";

export async function createGroup({name, ownerId}) {
    return Group.create({
        name,
        ownerId
    })
}

export async function listGroups(ownerId) {
    return Group.find({ ownerId })
        .select("-members -expenses -settlements")
        .sort({createdAt: -1, _id: -1})
        .lean()
        .exec()
}

export async function addGroupMember(groupId, ownerId, displayName) {
    const member = {_id: new Types.ObjectId(), displayName};
    const result = await Group.updateOne(
        {_id: groupId, ownerId},
        {$push: {members: member}},
        {runValidators: true},
    ).exec();

    return result.matchedCount ? toPublicMember(member) : null;
}

export async function listGroupMembers(groupId, ownerId) {
    const group = await Group.findOne({_id: groupId, ownerId})
        .select("members")
        .lean()
        .exec();

    return group ? (group.members ?? []).map(toPublicMember) : null;
}

function toPublicMember({_id, displayName}) {
    return {id: _id.toString(), displayName};
}
