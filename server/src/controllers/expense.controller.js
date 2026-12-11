import {addGroupExpense, listGroupExpenses, removeGroupExpense, updateGroupExpense} from "../services/expense.service.js";
import {expenseHistoryQuerySchema} from "../validation/expense.js";

const expenseErrors = {
    invalidParticipants: {status: 400, error: "New payer and split selections must be active members of the group"},
    invalidTotal: {status: 400, error: "Exact shares must sum to amountPaise"},
    invalidExpense: {status: 400, error: "Invalid resulting expense"},
    conflict: {status: 409, error: "Expense changed during this update"},
};

function sendExpenseResult(res, result, successStatus, notFoundMessage) {
    if (result.status === "notFound") {
        return res.status(404).json({error: notFoundMessage});
    }
    if (result.status === "saved") {
        return res.status(successStatus).json({data: result.expense});
    }
    const {status, error} = expenseErrors[result.status];
    return res.status(status).json({error});
}

export async function postGroupExpense(req, res, next) {
    try {
        const result = await addGroupExpense(req.params.groupId, req.user.id, res.locals.body);
        return sendExpenseResult(res, result, 201, "Group not found");
    } catch (err) {
        return next(err);
    }
}

export async function patchGroupExpense(req, res, next) {
    try {
        const {groupId, expenseId} = req.params;
        const result = await updateGroupExpense(groupId, expenseId, req.user.id, res.locals.body);
        return sendExpenseResult(res, result, 200, "Expense not found");
    } catch (err) {
        return next(err);
    }
}

export async function deleteGroupExpense(req, res, next) {
    try {
        const {groupId, expenseId} = req.params;
        const removed = await removeGroupExpense(groupId, expenseId, req.user.id);
        if (!removed) return res.status(404).json({error: "Expense not found"});
        return res.status(204).end();
    } catch (err) {
        return next(err);
    }
}

export async function getGroupExpenses(req, res, next) {
    try {
        const query = expenseHistoryQuerySchema.safeParse(req.query);
        if (!query.success) return res.status(400).json({error: "Invalid expense history query"});
        const history = await listGroupExpenses(req.params.groupId, req.user.id, query.data);
        if (!history) return res.status(404).json({error: "Group not found"});
        return res.status(200).json({data: history});
    } catch (err) {
        return next(err);
    }
}
