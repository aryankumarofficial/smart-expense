import {Router} from "express";
import {z} from "zod";
import {getGroupMembers, getGroups, postGroup, postGroupMember} from "../controllers/group.controller.js";
import {validateBody} from "../midlleware/validate-body.middleware.js";

const router = Router();
const groupIdSchema = z.string().regex(/^[a-f0-9]{24}$/i);
const memberSchema = z.strictObject({
    displayName: z.string().trim().min(1).max(100),
});

router.param("groupId", (_req, res, next, groupId) => {
    if (!groupIdSchema.safeParse(groupId).success) {
        return res.status(400).json({error: "Invalid group ID"});
    }
    return next();
});

router.get("/", getGroups);
router.post("/", postGroup);
router.get("/:groupId/members", getGroupMembers);
router.post("/:groupId/members", validateBody(memberSchema), postGroupMember);

export default router;
