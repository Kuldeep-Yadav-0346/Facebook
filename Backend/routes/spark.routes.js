import { Router } from "express";
import {
	AddSparkComment,
	DeleteSpark,
	DeleteSparkComment,
	GetAllSparks,
	GetSparkComments,
	GetUserSparks,
	ShareSpark,
	TagFriendsOnSpark,
	ToggleLikeSpark,
	UploadSpark,
} from "../controllers/spark.controller.js";
import { uploadSparkMedia } from "../middleware/sparkUpload.middleware.js";

const sparkRouter = Router();

sparkRouter.get("/", GetAllSparks);
sparkRouter.get("/user/:userId", GetUserSparks);
sparkRouter.post("/upload", uploadSparkMedia.single("media"), UploadSpark);
sparkRouter.delete("/:sparkId", DeleteSpark);
sparkRouter.post("/:sparkId/like", ToggleLikeSpark);
sparkRouter.get("/:sparkId/comments", GetSparkComments);
sparkRouter.post("/:sparkId/comments", AddSparkComment);
sparkRouter.delete("/:sparkId/comments/:commentId", DeleteSparkComment);
sparkRouter.post("/:sparkId/share", ShareSpark);
sparkRouter.post("/:sparkId/tags", TagFriendsOnSpark);

export default sparkRouter;
