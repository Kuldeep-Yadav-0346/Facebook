import AxiosClient from '../api/AxiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

const GroupApiClient = {
  createGroup: async (groupData) => {
    const response = await AxiosClient.post(API_ENDPOINTS.GROUPS.CREATE, groupData);
    return response.data;
  },
  joinGroup: async (groupIdOrPayload) => {
    const payload =
      typeof groupIdOrPayload === 'string'
        ? { groupId: groupIdOrPayload }
        : groupIdOrPayload;
    const response = await AxiosClient.post(API_ENDPOINTS.GROUPS.JOIN, payload);
    return response.data;
  },
  exitGroup: async (groupId) => {
    const response = await AxiosClient.delete(API_ENDPOINTS.GROUPS.EXIT, {
      data: { groupId },
    });
    return response.data;
  },
  deleteGroup: async (groupId) => {
    const response = await AxiosClient.delete(API_ENDPOINTS.GROUPS.DELETE, {
      data: { groupId },
    });
    return response.data;
  },
  updateGroup: async (groupData) => {
    const response = await AxiosClient.put(API_ENDPOINTS.GROUPS.UPDATE, groupData);
    return response.data;
  },
  getUserGroups: async () => {
    const response = await AxiosClient.get(API_ENDPOINTS.GROUPS.MY_GROUPS);
    return response.data;
  },
  getGroupDetails: async (groupId) => {
    const response = await AxiosClient.get(API_ENDPOINTS.GROUPS.DETAILS(groupId));
    return response.data;
  },
  searchGroups: async ({ q = '', limit = 20, offset = 0 } = {}) => {
    const response = await AxiosClient.get(API_ENDPOINTS.GROUPS.SEARCH, {
      params: { q, limit, offset },
    });
    return response.data;
  },
};

export default GroupApiClient;
