import AxiosClient from '../api/AxiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

const FriendApiClient = {
  addFriend: async (friendData) => {
    const payload =
      typeof friendData === 'string' ? { friend_id: friendData } : friendData;
    const response = await AxiosClient.post(API_ENDPOINTS.FRIENDS.ADD, payload);
    return response.data;
  },
  getFriends: async (status = 'accepted') => {
    const response = await AxiosClient.get(API_ENDPOINTS.FRIENDS.LIST, {
      params: { status },
    });
    return response.data;
  },
  deleteFriend: async (payloadOrId) => {
    const payload =
      typeof payloadOrId === 'string' ? { id: payloadOrId } : payloadOrId;
    const response = await AxiosClient.delete(API_ENDPOINTS.FRIENDS.DELETE, {
      data: payload,
      params: payload,
    });
    return response.data;
  },
  updateFriend: async (friendData) => {
    const response = await AxiosClient.put(API_ENDPOINTS.FRIENDS.UPDATE, friendData);
    return response.data;
  },
  searchFriends: async (queryOrCriteria) => {
    const payload =
      typeof queryOrCriteria === 'string'
        ? { query: queryOrCriteria }
        : queryOrCriteria;
    const response = await AxiosClient.post(API_ENDPOINTS.FRIENDS.SEARCH, payload);
    return response.data;
  },
};

export default FriendApiClient;
