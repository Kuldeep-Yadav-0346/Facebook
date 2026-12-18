import { Router } from "express";
import {
	AddGroupMember,
	GetGroupMembers,
	GetPendingRequests,
	HandleJoinRequest,
	RemoveGroupMember,
	RequestToJoinGroup,
	UpdateMemberRole,
} from "../controllers/members.controller.js";

const memberRouter = Router({ mergeParams: true });

memberRouter.get("/", GetGroupMembers);
memberRouter.get("/requests", GetPendingRequests);

memberRouter.post("/request", RequestToJoinGroup);

memberRouter.post("/add", AddGroupMember);
memberRouter.delete("/:memberId", RemoveGroupMember);
memberRouter.patch("/:memberId/role", UpdateMemberRole);
memberRouter.patch("/requests/:requestId", HandleJoinRequest);

export default memberRouter;
