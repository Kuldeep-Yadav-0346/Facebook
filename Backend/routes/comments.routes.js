import { Router } from "express";
import {
	GetPostComments,
	UserCreatecomment,
	UserDeletecomment,
	UserUpdateComment,
} from "../controllers/comment.controller.js";

const router = Router();

router.get("/user/comment/:postId", GetPostComments);
router.post("/user/comment", UserCreatecomment);
router.delete("/user/delete/comment", UserDeletecomment);
router.put("/user/update/comment", UserUpdateComment);

export default router;
