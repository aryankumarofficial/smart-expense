import {Group} from "../models/group.js";

export async function createGroup({name}) {
    return Group.create({
        name
    })
}

export async function listGroups() {
    return Group.find()
        .sort({createdAt: -1, _id: -1})
        .lean()
        .exec()
}