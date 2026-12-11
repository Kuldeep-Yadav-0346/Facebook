import { Router } from "express";
import {
  GetGroupMembers,
  GetPendingRequests,
  RequestToJoinGroup,
  AddGroupMember,
  RemoveGroupMember,
  UpdateMemberRole,
  HandleJoinRequest,
} from "../controllers/member.controller.js";

const memberRouter = Router({ mergeParams: true });

memberRouter.get("/", GetGroupMembers);
memberRouter.get("/requests", GetPendingRequests);

memberRouter.post("/request", RequestToJoinGroup);

memberRouter.post("/add", AddGroupMember);
memberRouter.delete("/:memberId", RemoveGroupMember);
memberRouter.patch("/:memberId/role", UpdateMemberRole);
memberRouter.patch("/requests/:requestId", HandleJoinRequest);

export default memberRouter;
