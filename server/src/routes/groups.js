import {Router} from "express";
import {z} from "zod";
import {deleteGroupExpense, getGroupExpenses, patchGroupExpense, postGroupExpense} from "../controllers/expense.controller.js";
import {getGroupMembers, getGroups, postGroup, postGroupMember} from "../controllers/group.controller.js";
import {validateBody} from "../midlleware/validate-body.middleware.js";
import {createExpenseSchema, objectIdSchema, patchExpenseSchema} from "../validation/expense.js";

const router = Router();
const memberSchema = z.strictObject({
    displayName: z.string().trim().min(1).max(100),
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

router.get("/", getGroups);
router.post("/", postGroup);
router.get("/:groupId/members", getGroupMembers);
router.post("/:groupId/members", validateBody(memberSchema), postGroupMember);
router.get("/:groupId/expenses", getGroupExpenses);
router.post("/:groupId/expenses", validateBody(createExpenseSchema), postGroupExpense);
router.patch("/:groupId/expenses/:expenseId", validateBody(patchExpenseSchema), patchGroupExpense);
router.delete("/:groupId/expenses/:expenseId", deleteGroupExpense);

export default router;
