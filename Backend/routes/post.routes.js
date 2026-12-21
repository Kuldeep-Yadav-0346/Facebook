import { Router } from "express";
import {
	DeleteUserPost,
	GetAllpost,
	SearchPost,
	UpdateUserPost,
	UserCreatepost,
	UserPostCreated,
} from "../controllers/post.controller.js";

const postrouter = Router();

postrouter.get("/users/post", GetAllpost);
postrouter.get("/user/post", UserPostCreated);
postrouter.post("/user/create/post", UserCreatepost);
postrouter.delete("/user/post/:id", DeleteUserPost);
postrouter.post("/user/search/post", SearchPost);
postrouter.put("/user/update/post", UpdateUserPost);

export default postrouter;
