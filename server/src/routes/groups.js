import {Router} from "express";
import {getGroups, postGroup} from "../controllers/group.controller.js";

const router = Router();

router.get("/", getGroups);
router.post("/", postGroup);

export default router;