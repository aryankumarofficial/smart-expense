import {Router} from "express";
import {z} from "zod";
import {deleteGroupExpense, getGroupExpenses, patchGroupExpense, postGroupExpense} from "../controllers/expense.controller.js";
import {getGroupMembers, getGroups, patchGroup, patchGroupMember, postGroup, postGroupMember} from "../controllers/group.controller.js";
import {getGroupBalances, getGroupSettlements, postGroupSettlement} from "../controllers/settlement.controller.js";
import {validateBody} from "../midlleware/validate-body.middleware.js";
import {createExpenseSchema, patchExpenseSchema} from "../validation/expense.js";
import {objectIdSchema, participantIdSchema} from "../validation/object-id.js";

const router = Router();
const memberSchema = z.strictObject({
    displayName: z.string().trim().min(1).max(100),
});
const groupNameSchema = z.strictObject({name: z.string().trim().min(1).max(100)});
const memberPatchSchema = z.union([memberSchema, z.strictObject({archived: z.literal(true)})]);
const settlementSchema = z.strictObject({
    fromParticipantId: participantIdSchema,
    toParticipantId: participantIdSchema,
    amountPaise: z.int().positive(),
}).refine(({fromParticipantId, toParticipantId}) => fromParticipantId !== toParticipantId, {
    path: ["toParticipantId"],
    message: "The sender and recipient must be different participants",
});

router.param("groupId", (_req, res, next, groupId) => {
    if (!objectIdSchema.safeParse(groupId).success) {
        return res.status(400).json({error: "Invalid group ID"});
    }
    return next();
});

router.param("expenseId", (_req, res, next, expenseId) => {
    if (!objectIdSchema.safeParse(expenseId).success) {
        return res.status(400).json({error: "Invalid expense ID"});
    }
    return next();
});

router.param("participantId", (req, res, next, participantId) => {
    const result = participantIdSchema.safeParse(participantId);
    if (!result.success) return res.status(400).json({error: "Invalid participant ID"});
    req.params.participantId = result.data;
    return next();
});

router.get("/", getGroups);
router.post("/", postGroup);
router.patch("/:groupId", validateBody(groupNameSchema), patchGroup);
router.get("/:groupId/members", getGroupMembers);
router.post("/:groupId/members", validateBody(memberSchema), postGroupMember);
router.patch("/:groupId/members/:participantId", validateBody(memberPatchSchema), patchGroupMember);
router.get("/:groupId/expenses", getGroupExpenses);
router.post("/:groupId/expenses", validateBody(createExpenseSchema), postGroupExpense);
router.patch("/:groupId/expenses/:expenseId", validateBody(patchExpenseSchema), patchGroupExpense);
router.delete("/:groupId/expenses/:expenseId", deleteGroupExpense);
router.get("/:groupId/balances", getGroupBalances);
router.get("/:groupId/settlements", getGroupSettlements);
router.post("/:groupId/settlements", validateBody(settlementSchema), postGroupSettlement);

export default router;
