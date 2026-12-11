import {Group} from "../models/group.js";

export async function createGroup({name, ownerId}) {
    return Group.create({
        name,
        ownerId
    })
}

export async function listGroups(ownerId) {
    return Group.find({ ownerId })
        .sort({createdAt: -1, _id: -1})
        .lean()
        .exec()
}