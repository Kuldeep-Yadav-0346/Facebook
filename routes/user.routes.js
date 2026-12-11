import { Router } from "express";
import { UserSignup, UserLogin, UserLogout, GetMe } from "../controllers/user.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/auth/signup", UserSignup);
router.post("/auth/login", UserLogin);
router.post("/auth/logout", authMiddleware, UserLogout);
router.get("/auth/me", authMiddleware, GetMe);

export default router;
