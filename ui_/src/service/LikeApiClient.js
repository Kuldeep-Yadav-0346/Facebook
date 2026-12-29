import AxiosClient from '../api/AxiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

const LikeApiClient = {
  likePost: async (postData) => {
    const payload = typeof postData === 'string' ? { post_id: postData } : postData;
    const response = await AxiosClient.post(API_ENDPOINTS.LIKES.LIKE, payload);
    return response.data;
  },
  getLikedPosts: async (userId) => {
    const response = await AxiosClient.get(API_ENDPOINTS.LIKES.ALL_LIKED, {
      params: userId ? { user_id: userId } : undefined,
    });
    return response.data;
  },
  dislikePost: async (postData) => {
    const payload = typeof postData === 'string' ? { post_id: postData } : postData;
    const response = await AxiosClient.post(API_ENDPOINTS.LIKES.DISLIKE, payload);
    return response.data;
  },
};

export default LikeApiClient;
