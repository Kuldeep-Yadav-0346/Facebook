import AxiosClient from '../api/AxiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

const MemberClient = {
  getGroupMembers: async (groupId) => {
    const response = await AxiosClient.get(API_ENDPOINTS.GROUP_MEMBERS.LIST(groupId));
    return response.data;
  },
  getPendingRequests: async (groupId) => {
    const response = await AxiosClient.get(
      API_ENDPOINTS.GROUP_MEMBERS.PENDING_REQUESTS(groupId)
    );
    return response.data;
  },
  requestToJoinGroup: async (groupId) => {
    const response = await AxiosClient.post(
      API_ENDPOINTS.GROUP_MEMBERS.REQUEST_JOIN(groupId)
    );
    return response.data;
  },
  addGroupMember: async (groupId, memberData) => {
    const response = await AxiosClient.post(
      API_ENDPOINTS.GROUP_MEMBERS.ADD(groupId),
      memberData
    );
    return response.data;
  },
  removeGroupMember: async (groupId, memberId) => {
    const response = await AxiosClient.delete(
      API_ENDPOINTS.GROUP_MEMBERS.REMOVE(groupId, memberId)
    );
    return response.data;
  },
  updateMemberRole: async (groupId, memberId, roleData) => {
    const payload = typeof roleData === 'string' ? { role: roleData } : roleData;
    const response = await AxiosClient.patch(
      API_ENDPOINTS.GROUP_MEMBERS.UPDATE_ROLE(groupId, memberId),
      payload
    );
    return response.data;
  },
  handleJoinRequest: async (groupId, requestId, actionData) => {
    const payload =
      typeof actionData === 'string' ? { status: actionData } : actionData;
    const response = await AxiosClient.patch(
      API_ENDPOINTS.GROUP_MEMBERS.HANDLE_REQUEST(groupId, requestId),
      payload
    );
    return response.data;
  },
};

export default MemberClient;
