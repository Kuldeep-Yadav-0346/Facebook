import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import GroupMessageClient from '../../service/GroupMessageClient';
import { updateUserProfile } from './authSlice';

const normalizeMessage = (msg) => ({
  id: msg.id,
  group_id: msg.group_id,
  sender_id: msg.sender_id,
  sender_name: msg.sender_name || msg.senderName || 'Member',
  sender_avatar_url: msg.sender_avatar_url || msg.senderAvatarUrl || null,
  content: msg.content ?? '',
  message_type: msg.message_type || 'text',
  media_url: msg.media_url || null,
  tagged_user_ids: Array.isArray(msg.tagged_user_ids)
    ? msg.tagged_user_ids
    : typeof msg.tagged_user_ids === 'string'
    ? (() => {
        try {
          return JSON.parse(msg.tagged_user_ids);
        } catch {
          return [];
        }
      })()
    : [],
  reply_to_id: msg.reply_to_id || null,
  reply_to_content: msg.reply_to_content || null,
  reply_to_sender_name: msg.reply_to_sender_name || null,
  is_edited: Boolean(msg.is_edited),
  created_at: msg.created_at || new Date().toISOString(),
  updated_at: msg.updated_at || msg.created_at || new Date().toISOString(),
});

const upsertChronologicalMessage = (list, msg) => {
  const existingIndex = list.findIndex((item) => item.id === msg.id);
  if (existingIndex !== -1) {
    list[existingIndex] = { ...list[existingIndex], ...msg };
    return;
  }
  list.push(msg);
};

export const fetchGroupMessages = createAsyncThunk(
  'groupMessages/fetchGroupMessages',
  async ({ groupId, limit = 50, offset = 0 }, { rejectWithValue }) => {
    try {
      const res = await GroupMessageClient.getGroupMessages(groupId, { limit, offset });
      const rows = Array.isArray(res?.data) ? res.data : [];
      return {
        groupId,
        messages: rows.map(normalizeMessage).reverse(),
      };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to load group messages');
    }
  }
);

export const sendGroupMessage = createAsyncThunk(
  'groupMessages/sendGroupMessage',
  async ({ groupId, content, file, reply_to_id = null }, { getState, rejectWithValue }) => {
    try {
      const authUser = getState()?.auth?.user;
      const res = await GroupMessageClient.sendMessage({
        groupId,
        content,
        file,
        reply_to_id,
      });
      const created = normalizeMessage({
        ...res?.data,
        sender_name: authUser?.name || authUser?.username || 'You',
        sender_avatar_url: authUser?.avatar_url || null,
      });
      return created;
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to send message');
    }
  }
);

export const sendTaggedGroupMessage = createAsyncThunk(
  'groupMessages/sendTaggedGroupMessage',
  async (
    { groupId, content, taggedUserIds, reply_to_id = null },
    { getState, rejectWithValue }
  ) => {
    try {
      const authUser = getState()?.auth?.user;
      const res = await GroupMessageClient.tagMembers({
        groupId,
        content,
        taggedUserIds,
        reply_to_id,
      });
      return normalizeMessage({
        ...res?.data,
        sender_name: authUser?.name || authUser?.username || 'You',
        sender_avatar_url: authUser?.avatar_url || null,
      });
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to send tagged message');
    }
  }
);

export const editGroupMessage = createAsyncThunk(
  'groupMessages/editGroupMessage',
  async ({ groupId, messageId, content }, { rejectWithValue }) => {
    try {
      await GroupMessageClient.editMessage({ messageId, content });
      return { groupId, messageId, content };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to edit message');
    }
  }
);

export const deleteGroupMessage = createAsyncThunk(
  'groupMessages/deleteGroupMessage',
  async ({ groupId, messageId }, { rejectWithValue }) => {
    try {
      await GroupMessageClient.deleteMessage(messageId);
      return { groupId, messageId };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to delete message');
    }
  }
);

const initialState = {
  messagesByGroupId: {},
  typingUsersByGroupId: {},
  socketConnected: false,
  loading: false,
  sending: false,
  error: null,
};

const groupMessagesSlice = createSlice({
  name: 'groupMessages',
  initialState,
  reducers: {
    socketConnectionChanged: (state, action) => {
      state.socketConnected = Boolean(action.payload);
    },
    receiveSocketMessage: (state, action) => {
      const normalized = normalizeMessage(action.payload);
      if (!normalized.group_id) return;
      if (!state.messagesByGroupId[normalized.group_id]) {
        state.messagesByGroupId[normalized.group_id] = [];
      }
      upsertChronologicalMessage(state.messagesByGroupId[normalized.group_id], normalized);
    },
    receiveSocketMessageUpdated: (state, action) => {
      const { groupId, messageId, content, is_edited } = action.payload;
      const list = state.messagesByGroupId[groupId];
      if (!list) return;
      const target = list.find((m) => m.id === messageId);
      if (target) {
        target.content = content;
        target.is_edited = Boolean(is_edited ?? true);
      }
    },
    receiveSocketMessageDeleted: (state, action) => {
      const { groupId, messageId } = action.payload;
      if (!state.messagesByGroupId[groupId]) return;
      state.messagesByGroupId[groupId] = state.messagesByGroupId[groupId].filter(
        (m) => m.id !== messageId
      );
    },
    receiveUserTyping: (state, action) => {
      const { groupId, userId, userName, isTyping } = action.payload;
      if (!groupId || !userId) return;
      if (!state.typingUsersByGroupId[groupId]) {
        state.typingUsersByGroupId[groupId] = {};
      }
      if (isTyping) {
        state.typingUsersByGroupId[groupId][userId] = userName || 'Someone';
      } else {
        delete state.typingUsersByGroupId[groupId][userId];
      }
    },
    clearGroupMessagesError: (state) => {
      state.error = null;
    },
    resetGroupMessagesState: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGroupMessages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGroupMessages.fulfilled, (state, action) => {
        state.loading = false;
        const { groupId, messages } = action.payload;
        state.messagesByGroupId[groupId] = messages;
      })
      .addCase(fetchGroupMessages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(sendGroupMessage.pending, (state) => {
        state.sending = true;
        state.error = null;
      })
      .addCase(sendGroupMessage.fulfilled, (state, action) => {
        state.sending = false;
        const msg = action.payload;
        if (!state.messagesByGroupId[msg.group_id]) {
          state.messagesByGroupId[msg.group_id] = [];
        }
        upsertChronologicalMessage(state.messagesByGroupId[msg.group_id], msg);
      })
      .addCase(sendGroupMessage.rejected, (state, action) => {
        state.sending = false;
        state.error = action.payload;
      })
      .addCase(sendTaggedGroupMessage.pending, (state) => {
        state.sending = true;
      })
      .addCase(sendTaggedGroupMessage.fulfilled, (state, action) => {
        state.sending = false;
        const msg = action.payload;
        if (!state.messagesByGroupId[msg.group_id]) {
          state.messagesByGroupId[msg.group_id] = [];
        }
        upsertChronologicalMessage(state.messagesByGroupId[msg.group_id], msg);
      })
      .addCase(sendTaggedGroupMessage.rejected, (state, action) => {
        state.sending = false;
        state.error = action.payload;
      })
      .addCase(editGroupMessage.fulfilled, (state, action) => {
        const { groupId, messageId, content } = action.payload;
        const list = state.messagesByGroupId[groupId];
        if (!list) return;
        const target = list.find((m) => m.id === messageId);
        if (target) {
          target.content = content;
          target.is_edited = true;
        }
      })
      .addCase(deleteGroupMessage.fulfilled, (state, action) => {
        const { groupId, messageId } = action.payload;
        if (!state.messagesByGroupId[groupId]) return;
        state.messagesByGroupId[groupId] = state.messagesByGroupId[groupId].filter(
          (m) => m.id !== messageId
        );
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        const updated = action.payload?.user;
        if (!updated?.id) return;
        Object.values(state.messagesByGroupId).forEach((messages) => {
          messages.forEach((msg) => {
            if (msg.sender_id === updated.id) {
              msg.sender_name = updated.name;
              msg.sender_avatar_url = updated.avatar_url || null;
            }
          });
        });
      });
  },
});

export const {
  socketConnectionChanged,
  receiveSocketMessage,
  receiveSocketMessageUpdated,
  receiveSocketMessageDeleted,
  receiveUserTyping,
  clearGroupMessagesError,
  resetGroupMessagesState,
} = groupMessagesSlice.actions;

export default groupMessagesSlice.reducer;
