import AxiosClient from "./AxiosClient";
// groupRouter.use("/user/group/:groupId/member", memberRouter);

const GroupApiClient = {
    createGroup: (groupData) => AxiosClient.post("/user/create/group", groupData),
    joinGroup: (groupData) => AxiosClient.post("/user/join/group", groupData),
    exitGroup: (groupId) => AxiosClient.delete(`/user/exits/group/${groupId}`),
    deleteGroup: (groupId) => AxiosClient.delete(`/user/delete/group/${groupId}`),
    updateGroup: (groupData) => AxiosClient.put("/user/update/group", groupData),
    getUserGroups: () => AxiosClient.get("/user/groups"),
    getGroupDetails: (groupId) => AxiosClient.get(`/user/group/${groupId}`),
    searchGroups: (searchCriteria) => AxiosClient.get("/user/groups/search", { params: searchCriteria }),
    s
}

export default GroupApiClient;