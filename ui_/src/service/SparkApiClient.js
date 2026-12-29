import AxiosClient from '../api/AxiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

const SparkApiClient = {
  getAllSparks: async ({ limit = 30, offset = 0 } = {}) => {
    const response = await AxiosClient.get(API_ENDPOINTS.SPARKS.LIST, {
      params: { limit, offset },
    });
    return response.data;
  },
  getUserSparks: async (userId) => {
    const response = await AxiosClient.get(API_ENDPOINTS.SPARKS.USER(userId));
    return response.data;
  },
  uploadSpark: async ({ file, caption = '', music_label = '', taggedUserIds = [] }) => {
    const formData = new FormData();
    formData.append('media', file);
    if (caption) formData.append('caption', caption);
    if (music_label) formData.append('music_label', music_label);
    if (Array.isArray(taggedUserIds) && taggedUserIds.length > 0) {
      formData.append('taggedUserIds', JSON.stringify(taggedUserIds));
    }
    const response = await AxiosClient.post(API_ENDPOINTS.SPARKS.UPLOAD, formData);
    return response.data;
  },
  deleteSpark: async (sparkId) => {
    const response = await AxiosClient.delete(API_ENDPOINTS.SPARKS.DELETE(sparkId));
    return response.data;
  },
  toggleLikeSpark: async (sparkId) => {
    const response = await AxiosClient.post(API_ENDPOINTS.SPARKS.LIKE(sparkId));
    return response.data;
  },
  getSparkComments: async (sparkId) => {
    const response = await AxiosClient.get(API_ENDPOINTS.SPARKS.COMMENTS(sparkId));
    return response.data;
  },
  addSparkComment: async (sparkId, { content, parent_comment_id = null }) => {
    const response = await AxiosClient.post(API_ENDPOINTS.SPARKS.COMMENTS(sparkId), {
      content,
      parent_comment_id,
    });
    return response.data;
  },
  deleteSparkComment: async (sparkId, commentId) => {
    const response = await AxiosClient.delete(
      API_ENDPOINTS.SPARKS.DELETE_COMMENT(sparkId, commentId)
    );
    return response.data;
  },
  shareSpark: async (sparkId, { sharedToUserId = null } = {}) => {
    const response = await AxiosClient.post(API_ENDPOINTS.SPARKS.SHARE(sparkId), {
      sharedToUserId,
    });
    return response.data;
  },
  tagFriendsOnSpark: async (sparkId, taggedUserIds = []) => {
    const response = await AxiosClient.post(API_ENDPOINTS.SPARKS.TAGS(sparkId), {
      taggedUserIds,
    });
    return response.data;
  },
};

export default SparkApiClient;
