import AxiosClient from '../api/AxiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

const PostApiClient = {
  getAllPosts: async () => {
    const response = await AxiosClient.get(API_ENDPOINTS.POSTS.GET_ALL);
    return response.data;
  },
  getUserPosts: async (userId) => {
    const response = await AxiosClient.get(API_ENDPOINTS.POSTS.GET_USER_POSTS, {
      params: userId ? { user_id: userId } : undefined,
      data: userId ? { user_id: userId } : undefined,
    });
    return response.data;
  },
  createPost: async (postData) => {
    const response = await AxiosClient.post(API_ENDPOINTS.POSTS.CREATE, postData);
    return response.data;
  },
  deletePost: async (postId) => {
    const response = await AxiosClient.delete(API_ENDPOINTS.POSTS.DELETE(postId));
    return response.data;
  },
  searchPosts: async (postTitle) => {
    const title =
      typeof postTitle === 'string' ? postTitle : postTitle?.post_title || '';
    const response = await AxiosClient.post(
      API_ENDPOINTS.POSTS.SEARCH,
      { post_title: title },
      { params: { title } }
    );
    return response.data;
  },
  updatePost: async (postData) => {
    const response = await AxiosClient.put(API_ENDPOINTS.POSTS.UPDATE, postData);
    return response.data;
  },
};

export default PostApiClient;
