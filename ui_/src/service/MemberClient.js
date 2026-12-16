// memberRouter.get("/", GetGroupMembers);
// memberRouter.get("/requests", GetPendingRequests);

// memberRouter.post("/request", RequestToJoinGroup);

// memberRouter.post("/add", AddGroupMember);
// memberRouter.delete("/:memberId", RemoveGroupMember);
// memberRouter.patch("/:memberId/role", UpdateMemberRole);
// memberRouter.patch("/requests/:requestId", HandleJoinRequest);
import AxiosClient from "./AxiosClient";

const MemberClient = {
  getGroupMembers: (groupId) => AxiosClient.get(`/user/group/${groupId}/members`),
  getPendingRequests: (groupId) => AxiosClient.get(`/user/group/${groupId}/requests`),
  requestToJoinGroup: (requestData) => AxiosClient.post("/user/group/request", requestData),
  addGroupMember: (memberData) => AxiosClient.post("/user/group/add/member", memberData),
  removeGroupMember: (memberId) => AxiosClient.delete(`/user/group/member/${memberId}`),
  updateMemberRole: (memberId, roleData) => AxiosClient.patch(`/user/group/member/${memberId}/role`, roleData),
  handleJoinRequest: (requestId, actionData) => AxiosClient.patch(`/user/group/requests/${requestId}`, actionData),
};

export default MemberClient;