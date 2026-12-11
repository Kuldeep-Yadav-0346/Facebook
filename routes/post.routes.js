import { Router } from "express";
import { GetAllpost,UserPostCreated,SearchPost,UserCreatepost,DeleteUserPost ,UpdateUserPost} from "../controllers/post.controller.js";


const postrouter = Router();


postrouter.get('users/post',GetAllpost);
postrouter.get('/user/post',UserPostCreated);
postrouter.post('/user/create/post', UserCreatepost)
postrouter.delete('/user/post/:id', DeleteUserPost)
postrouter.post('/user/search/post',SearchPost)
postrouter.put('/user/update/post',UpdateUserPost)

export default postrouter ;