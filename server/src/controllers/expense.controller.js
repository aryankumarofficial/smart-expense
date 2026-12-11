import {addGroupExpense, listGroupExpenses} from "../services/expense.service.js";

export async function postGroupExpense(req, res, next) {
    try {
        const result = await addGroupExpense(req.params.groupId, req.user.id, res.locals.body);
        if (result.status === "notFound") {
            return res.status(404).json({error: "Group not found"});
        }
        if (result.status === "invalidParticipants") {
            return res.status(400).json({error: "The payer and all split participants must belong to the group"});
        }
        return res.status(201).json({data: result.expense});
    } catch (err) {
        return next(err);
    }
}

export async function getGroupExpenses(req, res, next) {
    try {
        const expenses = await listGroupExpenses(req.params.groupId, req.user.id);
        if (!expenses) return res.status(404).json({error: "Group not found"});
        return res.status(200).json({data: expenses});
    } catch (err) {
        return next(err);
    }
}
