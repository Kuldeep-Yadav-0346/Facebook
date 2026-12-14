import { Router } from "express";
import {
  Membersendmessage,
  MembersDeleteMassage,
  MemberEditmessage,
  MemberTagtomembers,
  GetGroupMessages,
  GetGroupActivityStatus,
  RunInactiveGroupCleanupNow,
} from "../controllers/group_message.controller.js";
import { uploadGroupMedia } from "../middleware/groupUpload.middleware.js";

const gropmessage_Router = Router();

gropmessage_Router.post(
  "/member/send/message",
  uploadGroupMedia.single("media"),
  Membersendmessage
);
gropmessage_Router.delete("/member/delete/message", MembersDeleteMassage);
gropmessage_Router.put("/member/edit/message", MemberEditmessage);
gropmessage_Router.post("/member/@/member", MemberTagtomembers);
gropmessage_Router.get("/group/:groupId/messages", GetGroupMessages);
gropmessage_Router.get("/group/:groupId/activity", GetGroupActivityStatus);
gropmessage_Router.post("/admin/cleanup-inactive", RunInactiveGroupCleanupNow);

export default gropmessage_Router;
