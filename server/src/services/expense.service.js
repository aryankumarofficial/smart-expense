import {Types} from "mongoose";
import {Group} from "../models/group.js";
import {createExpenseSchema} from "../validation/expense.js";
import {splitEqual} from "./split-equal.js";

export async function addGroupExpense(groupId, ownerId, input) {
    const expense = buildExpense(new Types.ObjectId(), 0, input);
    if (!expense) return {status: "invalidTotal"};
    expense.createdAt = new Date();

    const ownedGroup = {_id: groupId, ownerId};
    const result = await Group.updateOne(
        {...ownedGroup, ...activeMembers(requiredMemberIds(expense))},
        {$push: {expenses: expense}},
        {runValidators: true},
    ).exec();

    if (result.matchedCount) return {status: "saved", expense: toPublicExpense(expense)};

    const groupExists = await Group.exists(ownedGroup).exec();
    return {status: groupExists ? "invalidParticipants" : "notFound"};
}

export async function updateGroupExpense(groupId, expenseId, ownerId, patch) {
    const scope = {_id: groupId, ownerId, "expenses._id": expenseId};
    const current = await findExpense(scope);
    if (!current) return {status: "notFound"};

    const {description, amountPaise, payerParticipantId, splits} = toPublicExpense(current);
    const {participantIds: newParticipants, splits: newSplits, ...fields} = patch;
    let splitInput;
    if (newParticipants) {
        splitInput = {participantIds: newParticipants};
    } else if (newSplits || current.splitType === "exact") {
        splitInput = {splits: newSplits ?? splits};
    } else {
        splitInput = {participantIds: splits.map(({participantId}) => participantId)};
    }

    const merged = createExpenseSchema.safeParse({
        description, amountPaise, payerParticipantId, ...fields, ...splitInput,
    });
    if (!merged.success) return {status: "invalidExpense"};

    const expense = buildExpense(current._id, (current.revision ?? 0) + 1, merged.data);
    if (!expense) return {status: "invalidTotal"};
    expense.createdAt = current.createdAt ?? current._id.getTimestamp();

    // Archived members may keep their existing role in this expense.
    const previousSplitIds = new Set(splits.map(({participantId}) => participantId));
    const newMemberRoles = expense.splits.map(({participantId}) => participantId)
        .filter(participantId => !previousSplitIds.has(participantId));
    if (expense.payerParticipantId !== payerParticipantId) newMemberRoles.push(expense.payerParticipantId);

    // Match the revision read above so a partial edit cannot overwrite a concurrent edit.
    const result = await Group.updateOne(
        {
            _id: groupId,
            ownerId,
            expenses: {$elemMatch: {_id: expenseId, revision: current.revision ?? {$exists: false}}},
            "members._id": {$all: requiredMemberIds(expense)},
            ...activeMembers(newMemberRoles),
        },
        {$set: {"expenses.$[expense]": expense}},
        {arrayFilters: [{"expense._id": expenseId}], runValidators: true},
    ).exec();
    if (result.matchedCount) return {status: "saved", expense: toPublicExpense(expense)};

    const latest = await findExpense(scope);
    if (!latest) return {status: "notFound"};
    return {status: latest.revision === current.revision ? "invalidParticipants" : "conflict"};
}

export async function removeGroupExpense(groupId, expenseId, ownerId) {
    const result = await Group.updateOne(
        {_id: groupId, ownerId, "expenses._id": expenseId},
        {$pull: {expenses: {_id: expenseId}}},
    ).exec();
    return result.matchedCount > 0;
}

const expensePageSize = 10;

export async function listGroupExpenses(groupId, ownerId, {search, payerParticipantId, page}) {
    const group = await Group.findOne({_id: groupId, ownerId})
        .select("expenses")
        .lean()
        .exec();

    if (!group) return null;

    const term = search.toLowerCase();
    const matches = (group.expenses ?? []).filter(expense =>
        (!payerParticipantId || String(expense.payerParticipantId) === payerParticipantId) &&
        (!term || expense.description.toLowerCase().includes(term)),
    ).sort((a, b) => {
        // Expenses saved before createdAt was added still have an ObjectId creation timestamp.
        const timeDifference = (b.createdAt ?? b._id.getTimestamp()) - (a.createdAt ?? a._id.getTimestamp());
        return timeDifference || Buffer.compare(b._id.id, a._id.id);
    });

    const totalPages = Math.max(1, Math.ceil(matches.length / expensePageSize));
    const currentPage = Math.min(page, totalPages);
    const start = (currentPage - 1) * expensePageSize;
    return {expenses: matches.slice(start, start + expensePageSize).map(toPublicExpense), page: currentPage, totalPages};
}

async function findExpense(scope) {
    const group = await Group.findOne(scope).select({"expenses.$": 1}).lean().exec();
    return group?.expenses?.[0];
}

function buildExpense(_id, revision, {description, amountPaise, payerParticipantId, participantIds, splits}) {
    if (splits) {
        const total = splits.reduce((sum, {sharePaise}) => sum + BigInt(sharePaise), 0n);
        if (total !== BigInt(amountPaise)) return null;
    }
    return {
        _id,
        revision,
        description,
        amountPaise,
        payerParticipantId,
        splitType: splits ? "exact" : "equal",
        splits: splits ?? splitEqual(amountPaise, participantIds),
    };
}

function requiredMemberIds({payerParticipantId, splits}) {
    return [...new Set([payerParticipantId, ...splits.map(({participantId}) => participantId)])];
}

function activeMembers(ids) {
    if (!ids.length) return {};
    return {$and: [...new Set(ids)].map(_id => ({
        members: {$elemMatch: {_id, archived: {$ne: true}}},
    }))};
}

function toPublicExpense({_id, description, amountPaise, payerParticipantId, splits, splitType}) {
    return {
        id: String(_id),
        description,
        amountPaise,
        payerParticipantId: String(payerParticipantId),
        splits: splits.map(({participantId, sharePaise}) => ({participantId: String(participantId), sharePaise})),
        ...(splitType === "exact" ? {splitType} : {}),
    };
}
