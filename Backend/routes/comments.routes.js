import { Router } from "express";
import {
	UserCreatecomment,
	UserDeletecomment,
	UserUpdateComment,
} from "../controllers/comment.controller.js";

const router = Router();

router.post("/user/comment", UserCreatecomment);
router.delete("/user/delete/comment", UserDeletecomment);
router.put("/user/update/comment", UserUpdateComment);

export default router;
