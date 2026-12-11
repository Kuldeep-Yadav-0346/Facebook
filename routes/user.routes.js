import { Router } from "express";
import { UserSignup ,UserLogin} from "../controllers/user.controller.js";


const router = Router();


router.post('/auth/signup',UserSignup)
router.post('/auth/login' , UserLogin)




export default router ;