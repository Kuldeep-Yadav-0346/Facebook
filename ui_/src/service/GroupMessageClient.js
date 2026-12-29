import AxiosClient from '../api/AxiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

const GroupMessageClient = {
  sendMessage: async ({ groupId, content, file, reply_to_id = null, message_type }) => {
    if (file) {
      const formData = new FormData();
      formData.append('groupId', groupId);
      if (content) formData.append('content', content);
      if (reply_to_id) formData.append('reply_to_id', reply_to_id);
      formData.append('media', file);

      const response = await AxiosClient.post(
        API_ENDPOINTS.GROUP_MESSAGES.SEND,
        formData
      );
      return response.data;
    }

    const response = await AxiosClient.post(API_ENDPOINTS.GROUP_MESSAGES.SEND, {
      groupId,
      content,
      reply_to_id,
      ...(message_type ? { message_type } : {}),
    });
    return response.data;
  },
  deleteMessage: async (messageIdOrPayload) => {
    const payload =
      typeof messageIdOrPayload === 'string'
        ? { messageId: messageIdOrPayload }
        : messageIdOrPayload;
    const response = await AxiosClient.delete(API_ENDPOINTS.GROUP_MESSAGES.DELETE, {
      data: payload,
    });
    return response.data;
  },
  editMessage: async ({ messageId, content }) => {
    const response = await AxiosClient.put(API_ENDPOINTS.GROUP_MESSAGES.EDIT, {
      messageId,
      content,
    });
    return response.data;
  },
  tagMembers: async ({ groupId, content, taggedUserIds, reply_to_id = null }) => {
    const response = await AxiosClient.post(API_ENDPOINTS.GROUP_MESSAGES.TAG, {
      groupId,
      content,
      taggedUserIds,
      reply_to_id,
    });
    return response.data;
  },
  getGroupMessages: async (groupId, { limit = 50, offset = 0 } = {}) => {
    const response = await AxiosClient.get(API_ENDPOINTS.GROUP_MESSAGES.LIST(groupId), {
      params: { limit, offset },
    });
    return response.data;
  },
  getGroupActivityStatus: async (groupId) => {
    const response = await AxiosClient.get(API_ENDPOINTS.GROUP_MESSAGES.ACTIVITY(groupId));
    return response.data;
  },
  cleanupInactiveGroups: async () => {
    const response = await AxiosClient.post(
      API_ENDPOINTS.GROUP_MESSAGES.CLEANUP_INACTIVE
    );
    return response.data;
  },
};

export default GroupMessageClient;
