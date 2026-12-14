import { Router } from "express";
import {
	GetUserfriend,
	UseraAddfriend,
	UserDeletefriend,
	UserSearchfriend,
	UserUpdatefriend,
} from "../controllers/friends.controller.js";

const friendsRouter = Router();
friendsRouter.post("/user/add/friend", UseraAddfriend);
friendsRouter.get("/user/friends", GetUserfriend);
friendsRouter.delete("/user/delete/friend", UserDeletefriend);
friendsRouter.put("/user/update/friend", UserUpdatefriend);
friendsRouter.post("/user/search/friend", UserSearchfriend);

export default friendsRouter;
