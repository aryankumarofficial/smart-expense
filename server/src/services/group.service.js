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

export function renameGroup(groupId, ownerId, name) {
    return Group.findOneAndUpdate(
        {_id: groupId, ownerId},
        {$set: {name}},
        {returnDocument: "after", runValidators: true},
    ).select("-members -expenses -settlements").lean().exec();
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

export async function updateGroupMember(groupId, ownerId, participantId, patch) {
    const field = patch.archived ? "archived" : "displayName";
    const group = await Group.findOneAndUpdate(
        {_id: groupId, ownerId, "members._id": participantId},
        {$set: {[`members.$.${field}`]: patch[field]}},
        {returnDocument: "after", runValidators: true},
    ).select("members").lean().exec();
    return group ? toPublicMember(group.members.find(member => String(member._id) === participantId)) : null;
}

function toPublicMember({_id, displayName, archived = false}) {
    return {id: _id.toString(), displayName, archived};
}
