import { Router } from "express";
import {
	GetMe,
	UpdateUserProfile,
	UserLogin,
	UserLogout,
	UserSignup,
} from "../controllers/user.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { uploadUserAvatar } from "../middleware/avatarUpload.middleware.js";

const router = Router();

router.post("/auth/signup", uploadUserAvatar.single("avatar"), UserSignup);
router.post("/auth/login", UserLogin);
router.post("/auth/logout", authMiddleware, UserLogout);
router.get("/auth/me", authMiddleware, GetMe);
router.put(
	"/profile",
	authMiddleware,
	uploadUserAvatar.single("avatar"),
	UpdateUserProfile,
);
router.patch(
	"/profile",
	authMiddleware,
	uploadUserAvatar.single("avatar"),
	UpdateUserProfile,
);
router.post(
	"/profile/avatar",
	authMiddleware,
	uploadUserAvatar.single("avatar"),
	UpdateUserProfile,
);

export default router;
