import { Router} from 'express'
import {UserLikepost,AllLikedpost,Userdislikepost} from '../controllers/likes.controller.js'
const router =  Router()

router.post('/user/like/post',UserLikepost);
router.get('/user/all/liked/post',AllLikedpost);
router.post('/user/dislike/post',Userdislikepost);


export default router ;