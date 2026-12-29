import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import GroupApiClient from '../../service/GroupApiClient';
import GroupMessageClient from '../../service/GroupMessageClient';
import MemberClient from '../../service/MemberClient';
import { updateUserProfile } from './authSlice';

export const fetchUserGroups = createAsyncThunk(
  'groups/fetchUserGroups',
  async (_, { rejectWithValue }) => {
    try {
      const res = await GroupApiClient.getUserGroups();
      return Array.isArray(res?.data) ? res.data : [];
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to load your groups');
    }
  }
);

export const searchGroups = createAsyncThunk(
  'groups/searchGroups',
  async ({ q = '', limit = 20, offset = 0 } = {}, { rejectWithValue }) => {
    try {
      const res = await GroupApiClient.searchGroups({ q, limit, offset });
      return Array.isArray(res?.data) ? res.data : [];
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to search groups');
    }
  }
);

export const fetchGroupDetails = createAsyncThunk(
  'groups/fetchGroupDetails',
  async (groupId, { rejectWithValue }) => {
    try {
      const res = await GroupApiClient.getGroupDetails(groupId);
      return { groupId, details: res?.data || null };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to load group details');
    }
  }
);

export const createGroup = createAsyncThunk(
  'groups/createGroup',
  async ({ name, description, is_private = false, is_protected = false }, { dispatch, rejectWithValue }) => {
    try {
      const res = await GroupApiClient.createGroup({
        name,
        description,
        is_private,
        is_protected: is_protected ? 1 : 0,
      });
      await dispatch(fetchUserGroups());
      return res?.data || null;
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to create group');
    }
  }
);

export const updateGroup = createAsyncThunk(
  'groups/updateGroup',
  async (payload, { dispatch, rejectWithValue }) => {
    try {
      await GroupApiClient.updateGroup(payload);
      await dispatch(fetchUserGroups());
      if (payload.groupId) {
        await dispatch(fetchGroupDetails(payload.groupId));
      }
      return payload;
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to update group');
    }
  }
);

export const deleteGroup = createAsyncThunk(
  'groups/deleteGroup',
  async (groupId, { dispatch, rejectWithValue }) => {
    try {
      await GroupApiClient.deleteGroup(groupId);
      await dispatch(fetchUserGroups());
      await dispatch(searchGroups());
      return groupId;
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to delete group');
    }
  }
);

export const joinGroup = createAsyncThunk(
  'groups/joinGroup',
  async (groupId, { dispatch, rejectWithValue }) => {
    try {
      const res = await GroupApiClient.joinGroup(groupId);
      await dispatch(fetchUserGroups());
      await dispatch(searchGroups());
      return { groupId, message: res?.message };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to join group');
    }
  }
);

export const exitGroup = createAsyncThunk(
  'groups/exitGroup',
  async (groupId, { dispatch, rejectWithValue }) => {
    try {
      const res = await GroupApiClient.exitGroup(groupId);
      await dispatch(fetchUserGroups());
      await dispatch(searchGroups());
      return { groupId, message: res?.message };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to exit group');
    }
  }
);

export const fetchGroupMembers = createAsyncThunk(
  'groups/fetchGroupMembers',
  async (groupId, { rejectWithValue }) => {
    try {
      const res = await MemberClient.getGroupMembers(groupId);
      return { groupId, members: Array.isArray(res?.data) ? res.data : [] };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to load group members');
    }
  }
);

export const fetchPendingJoinRequests = createAsyncThunk(
  'groups/fetchPendingJoinRequests',
  async (groupId, { rejectWithValue }) => {
    try {
      const res = await MemberClient.getPendingRequests(groupId);
      return { groupId, requests: Array.isArray(res?.data) ? res.data : [] };
    } catch (err) {
      return rejectWithValue(err?.message || 'Unable to load pending requests');
    }
  }
);

export const requestToJoinGroup = createAsyncThunk(
  'groups/requestToJoinGroup',
  async (groupId, { dispatch, rejectWithValue }) => {
    try {
      const res = await MemberClient.requestToJoinGroup(groupId);
      await dispatch(fetchUserGroups());
      return { groupId, message: res?.message, data: res?.data || null };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to submit join request');
    }
  }
);

export const addGroupMember = createAsyncThunk(
  'groups/addGroupMember',
  async ({ groupId, userId, role = 'member' }, { dispatch, rejectWithValue }) => {
    try {
      const res = await MemberClient.addGroupMember(groupId, { userId, role });
      await dispatch(fetchGroupMembers(groupId));
      return { groupId, member: res?.data || null };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to add member');
    }
  }
);

export const removeGroupMember = createAsyncThunk(
  'groups/removeGroupMember',
  async ({ groupId, memberId }, { dispatch, rejectWithValue }) => {
    try {
      await MemberClient.removeGroupMember(groupId, memberId);
      await dispatch(fetchGroupMembers(groupId));
      return { groupId, memberId };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to remove member');
    }
  }
);

export const updateMemberRole = createAsyncThunk(
  'groups/updateMemberRole',
  async ({ groupId, memberId, role }, { dispatch, rejectWithValue }) => {
    try {
      await MemberClient.updateMemberRole(groupId, memberId, role);
      await dispatch(fetchGroupMembers(groupId));
      return { groupId, memberId, role };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to update member role');
    }
  }
);

export const handleJoinRequest = createAsyncThunk(
  'groups/handleJoinRequest',
  async ({ groupId, requestId, status }, { dispatch, rejectWithValue }) => {
    try {
      await MemberClient.handleJoinRequest(groupId, requestId, status);
      await dispatch(fetchPendingJoinRequests(groupId));
      await dispatch(fetchGroupMembers(groupId));
      return { groupId, requestId, status };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to process join request');
    }
  }
);

export const fetchGroupActivity = createAsyncThunk(
  'groups/fetchGroupActivity',
  async (groupId, { rejectWithValue }) => {
    try {
      const res = await GroupMessageClient.getGroupActivityStatus(groupId);
      return { groupId, activity: res?.data || null };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to load group activity');
    }
  }
);

const initialState = {
  myGroups: [],
  discoverGroups: [],
  activeGroupId: null,
  groupDetailsById: {},
  membersByGroupId: {},
  pendingRequestsByGroupId: {},
  activityByGroupId: {},
  requestedGroupIds: [],
  loading: false,
  detailsLoading: false,
  actionLoading: false,
  error: null,
};

const groupsSlice = createSlice({
  name: 'groups',
  initialState,
  reducers: {
    setActiveGroupId: (state, action) => {
      state.activeGroupId = action.payload;
    },
    clearGroupsError: (state) => {
      state.error = null;
    },
    resetGroupsState: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserGroups.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserGroups.fulfilled, (state, action) => {
        state.loading = false;
        state.myGroups = action.payload;
        if (
          action.payload.length > 0 &&
          (!state.activeGroupId ||
            !action.payload.some((g) => g.id === state.activeGroupId))
        ) {
          state.activeGroupId = action.payload[0].id;
        } else if (action.payload.length === 0) {
          state.activeGroupId = null;
        }
      })
      .addCase(fetchUserGroups.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(searchGroups.fulfilled, (state, action) => {
        state.discoverGroups = action.payload;
      })
      .addCase(fetchGroupDetails.pending, (state) => {
        state.detailsLoading = true;
      })
      .addCase(fetchGroupDetails.fulfilled, (state, action) => {
        state.detailsLoading = false;
        const { groupId, details } = action.payload;
        if (details) {
          state.groupDetailsById[groupId] = details;
        }
      })
      .addCase(fetchGroupDetails.rejected, (state) => {
        state.detailsLoading = false;
      })
      .addCase(createGroup.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(createGroup.fulfilled, (state, action) => {
        state.actionLoading = false;
        if (action.payload?.id) {
          state.activeGroupId = action.payload.id;
        }
      })
      .addCase(createGroup.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })
      .addCase(deleteGroup.fulfilled, (state, action) => {
        const groupId = action.payload;
        delete state.groupDetailsById[groupId];
        delete state.membersByGroupId[groupId];
        delete state.pendingRequestsByGroupId[groupId];
        delete state.activityByGroupId[groupId];
        if (state.activeGroupId === groupId) {
          state.activeGroupId = state.myGroups[0]?.id || null;
        }
      })
      .addCase(exitGroup.fulfilled, (state, action) => {
        const { groupId } = action.payload;
        if (state.activeGroupId === groupId) {
          state.activeGroupId = state.myGroups[0]?.id || null;
        }
      })
      .addCase(fetchGroupMembers.fulfilled, (state, action) => {
        const { groupId, members } = action.payload;
        state.membersByGroupId[groupId] = members;
      })
      .addCase(fetchPendingJoinRequests.fulfilled, (state, action) => {
        const { groupId, requests } = action.payload;
        state.pendingRequestsByGroupId[groupId] = requests;
      })
      .addCase(requestToJoinGroup.fulfilled, (state, action) => {
        const { groupId } = action.payload;
        if (!state.requestedGroupIds.includes(groupId)) {
          state.requestedGroupIds.push(groupId);
        }
      })
      .addCase(fetchGroupActivity.fulfilled, (state, action) => {
        const { groupId, activity } = action.payload;
        state.activityByGroupId[groupId] = activity;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        const updated = action.payload?.user;
        if (!updated?.id) return;
        Object.values(state.membersByGroupId).forEach((members) => {
          members.forEach((m) => {
            if (m.user_id === updated.id) {
              m.name = updated.name;
              m.avatar_url = updated.avatar_url || null;
            }
          });
        });
      });
  },
});

export const { setActiveGroupId, clearGroupsError, resetGroupsState } =
  groupsSlice.actions;

export default groupsSlice.reducer;
