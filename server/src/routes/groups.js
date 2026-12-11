import {Router} from "express";
import {z} from "zod";
import {getGroupExpenses, postGroupExpense} from "../controllers/expense.controller.js";
import {getGroupMembers, getGroups, postGroup, postGroupMember} from "../controllers/group.controller.js";
import {validateBody} from "../midlleware/validate-body.middleware.js";

const router = Router();
const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i);
const memberSchema = z.strictObject({
    displayName: z.string().trim().min(1).max(100),
});
const participantIdSchema = objectIdSchema.transform(id => id.toLowerCase());
const expenseSchema = z.strictObject({
    description: z.string().trim().min(1),
    amountPaise: z.int().positive(),
    payerParticipantId: participantIdSchema,
    participantIds: z.array(participantIdSchema).min(1).refine(
        ids => new Set(ids).size === ids.length,
        {message: "Split participants must be unique"},
    ),
});

router.param("groupId", (_req, res, next, groupId) => {
    if (!objectIdSchema.safeParse(groupId).success) {
        return res.status(400).json({error: "Invalid group ID"});
    }
    return next();
});

router.get("/", getGroups);
router.post("/", postGroup);
router.get("/:groupId/members", getGroupMembers);
router.post("/:groupId/members", validateBody(memberSchema), postGroupMember);
router.get("/:groupId/expenses", getGroupExpenses);
router.post("/:groupId/expenses", validateBody(expenseSchema), postGroupExpense);

export default router;
