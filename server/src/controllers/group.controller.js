import {addGroupMember, createGroup, listGroupMembers, listGroups, renameGroup, updateGroupMember} from "../services/group.service.js";

export async function postGroup(req, res, next) {
    const rawName = req.body?.name;
    const name = typeof rawName === 'string' ? rawName.trim() : rawName;

    if (!name || name.length > 100) {
        return res.status(400).json({
            error: 'Name must be a string of 1 to 100 characters.',
        })
    }
    try {
        const group = await createGroup({name, ownerId: req.user.id});
        return res.status(201).json({data: group});
    } catch (err) {
        return next(err);
    }
}

export async function getGroups(req, res, next) {
    try {
        const groups = await listGroups(req.user.id);
        return res.status(200).json({data: groups});
    } catch (err) {
        return next(err);
    }
}

export async function patchGroup(req, res, next) {
    try {
        const group = await renameGroup(req.params.groupId, req.user.id, res.locals.body.name);
        if (!group) return res.status(404).json({error: "Group not found"});
        return res.json({data: group});
    } catch (err) {
        return next(err);
    }
}

export async function patchGroupMember(req, res, next) {
    try {
        const {groupId, participantId} = req.params;
        const member = await updateGroupMember(groupId, req.user.id, participantId, res.locals.body);
        if (!member) return res.status(404).json({error: "Member not found"});
        return res.json({data: member});
    } catch (err) {
        return next(err);
    }
}

export async function postGroupMember(req, res, next) {
    try {
        const member = await addGroupMember(req.params.groupId, req.user.id, res.locals.body.displayName);
        if (!member) return res.status(404).json({error: "Group not found"});
        return res.status(201).json({data: member});
    } catch (err) {
        return next(err);
    }
}

export async function getGroupMembers(req, res, next) {
    try {
        const members = await listGroupMembers(req.params.groupId, req.user.id);
        if (!members) return res.status(404).json({error: "Group not found"});
        return res.status(200).json({data: members});
    } catch (err) {
        return next(err);
    }
}
