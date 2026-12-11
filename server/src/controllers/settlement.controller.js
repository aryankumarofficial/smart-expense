import {addGroupSettlement, calculateGroupBalances, listGroupSettlements} from "../services/settlement.service.js";

export async function postGroupSettlement(req, res, next) {
    try {
        const result = await addGroupSettlement(req.params.groupId, req.user.id, res.locals.body);
        if (result.status === "notFound") {
            return res.status(404).json({error: "Group not found"});
        }
        if (result.status === "invalidParticipants") {
            return res.status(400).json({error: "Both participants must belong to the group"});
        }
        return res.status(201).json({data: result.settlement});
    } catch (err) {
        return next(err);
    }
}

export async function getGroupSettlements(req, res, next) {
    try {
        const settlements = await listGroupSettlements(req.params.groupId, req.user.id);
        if (!settlements) return res.status(404).json({error: "Group not found"});
        return res.status(200).json({data: settlements});
    } catch (err) {
        return next(err);
    }
}

export async function getGroupBalances(req, res, next) {
    try {
        const balances = await calculateGroupBalances(req.params.groupId, req.user.id);
        if (!balances) return res.status(404).json({error: "Group not found"});
        return res.status(200).json({data: balances});
    } catch (err) {
        return next(err);
    }
}
