import { Router } from "express";
import memberRouter from "./member.routes.js";
import {
  UserCreateGroup,
  UserJoinGroup,
  UserExitsGroup,
  UserDeleteGroup,
  UserUpdateGroup,
  GetUserGroups,
  GetGroupDetails,
  SearchGroups,
} from "../controllers/group.comtrollers.js";

const groupRouter = Router();

groupRouter.post("/user/create/group", UserCreateGroup);
groupRouter.post("/user/join/group", UserJoinGroup);
groupRouter.delete("/user/exits/group", UserExitsGroup);
groupRouter.delete("/user/delete/group", UserDeleteGroup);
groupRouter.put("/user/update/group", UserUpdateGroup);

groupRouter.get("/user/groups", GetUserGroups);
groupRouter.get("/user/group/:groupId", GetGroupDetails);
groupRouter.get("/user/groups/search", SearchGroups);

groupRouter.use("/user/group/:groupId/member", memberRouter);

export default groupRouter;
