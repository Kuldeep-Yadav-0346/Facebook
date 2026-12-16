import AxiosClient from "../api/AxiosClient";
const GroupMessageClient = {
  sendMessage: (messageData) =>
    AxiosClient.post("/member/send/message", messageData),
  deleteMessage: (messageData) =>
    AxiosClient.delete("/member/delete/message", { data: messageData }),
  editMessage: (messageData) =>
    AxiosClient.put("/member/edit/message", messageData),
  tagMembers: (tagData) =>
    AxiosClient.post("/member/@/member", tagData),
  getGroupMessages: (groupId) =>
    AxiosClient.get(`/group/${groupId}/messages`),
  getGroupActivityStatus: (groupId) =>
    AxiosClient.get(`/group/${groupId}/activity`),
  cleanupInactiveGroups: () =>
    AxiosClient.post("/admin/cleanup-inactive"),
};

export default GroupMessageClient;