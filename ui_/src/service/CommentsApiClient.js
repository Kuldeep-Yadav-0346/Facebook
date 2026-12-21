import AxiosClient from '../api/AxiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

const CommentsApiClient = {
  getPostComments: async (postId) => {
    const response = await AxiosClient.get(API_ENDPOINTS.COMMENTS.LIST(postId));
    return response.data;
  },
  createComment: async (commentData) => {
    const response = await AxiosClient.post(API_ENDPOINTS.COMMENTS.CREATE, commentData);
    return response.data;
  },
  deleteComment: async (commentData) => {
    const payload =
      typeof commentData === 'string' ? { comment_id: commentData } : commentData;
    const response = await AxiosClient.delete(API_ENDPOINTS.COMMENTS.DELETE, {
      data: payload,
    });
    return response.data;
  },
  updateComment: async (commentData) => {
    const response = await AxiosClient.put(API_ENDPOINTS.COMMENTS.UPDATE, commentData);
    return response.data;
  },
};

export default CommentsApiClient;
