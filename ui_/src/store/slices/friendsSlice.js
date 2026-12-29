import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import FriendApiClient from '../../service/FriendApIClient';

export const fetchFriendsByStatus = createAsyncThunk(
  'friends/fetchFriendsByStatus',
  async (status = 'accepted', { rejectWithValue }) => {
    try {
      const res = await FriendApiClient.getFriends(status);
      return {
        status,
        friends: Array.isArray(res?.friends) ? res.friends : [],
      };
    } catch (err) {
      return rejectWithValue(err?.message || `Failed to load ${status} friends`);
    }
  }
);

export const fetchAllFriendBuckets = createAsyncThunk(
  'friends/fetchAllFriendBuckets',
  async (_, { dispatch }) => {
    await Promise.allSettled([
      dispatch(fetchFriendsByStatus('accepted')),
      dispatch(fetchFriendsByStatus('pending')),
      dispatch(fetchFriendsByStatus('blocked')),
    ]);
    return true;
  }
);

export const searchUsers = createAsyncThunk(
  'friends/searchUsers',
  async (query, { rejectWithValue }) => {
    try {
      const trimmed = String(query || '').trim();
      if (!trimmed) return { query: '', results: [] };
      const res = await FriendApiClient.searchFriends(trimmed);
      return {
        query: trimmed,
        results: Array.isArray(res?.results) ? res.results : [],
      };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to search users');
    }
  }
);

export const sendFriendRequest = createAsyncThunk(
  'friends/sendFriendRequest',
  async (friendId, { dispatch, rejectWithValue }) => {
    try {
      const res = await FriendApiClient.addFriend({
        friend_id: friendId,
        status: 'pending',
      });
      await dispatch(fetchFriendsByStatus('pending'));
      return { friendId, friendship: res?.data || null, message: res?.message };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to send friend request');
    }
  }
);

export const respondToFriendRequest = createAsyncThunk(
  'friends/respondToFriendRequest',
  async ({ id, friend_id, status }, { dispatch, rejectWithValue }) => {
    try {
      const res = await FriendApiClient.updateFriend({ id, friend_id, status });
      await dispatch(fetchAllFriendBuckets());
      return { id, friend_id, status, message: res?.message };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to update friend status');
    }
  }
);

export const removeFriend = createAsyncThunk(
  'friends/removeFriend',
  async ({ id, friend_id }, { dispatch, rejectWithValue }) => {
    try {
      await FriendApiClient.deleteFriend(id ? { id } : { friend_id });
      await dispatch(fetchAllFriendBuckets());
      return { id, friend_id };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to remove friend');
    }
  }
);

const initialState = {
  accepted: [],
  pending: [],
  blocked: [],
  onlineUserIds: [],
  searchResults: [],
  searchQuery: '',
  loading: false,
  searching: false,
  actionLoading: false,
  error: null,
};

const friendsSlice = createSlice({
  name: 'friends',
  initialState,
  reducers: {
    setOnlineUserIds: (state, action) => {
      state.onlineUserIds = Array.isArray(action.payload) ? action.payload : [];
    },
    setUserPresence: (state, action) => {
      const { userId, isOnline } = action.payload || {};
      if (!userId) return;
      if (isOnline) {
        if (!state.onlineUserIds.includes(userId)) {
          state.onlineUserIds.push(userId);
        }
      } else {
        state.onlineUserIds = state.onlineUserIds.filter((id) => id !== userId);
      }
    },
    clearFriendSearch: (state) => {
      state.searchResults = [];
      state.searchQuery = '';
    },
    clearFriendsError: (state) => {
      state.error = null;
    },
    resetFriendsState: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFriendsByStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFriendsByStatus.fulfilled, (state, action) => {
        state.loading = false;
        const { status, friends } = action.payload;
        if (status === 'accepted') state.accepted = friends;
        else if (status === 'pending') state.pending = friends;
        else if (status === 'blocked') state.blocked = friends;
      })
      .addCase(fetchFriendsByStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(searchUsers.pending, (state) => {
        state.searching = true;
        state.error = null;
      })
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.searching = false;
        state.searchQuery = action.payload.query;
        state.searchResults = action.payload.results;
      })
      .addCase(searchUsers.rejected, (state, action) => {
        state.searching = false;
        state.error = action.payload;
      })
      .addCase(sendFriendRequest.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(sendFriendRequest.fulfilled, (state, action) => {
        state.actionLoading = false;
        const { friendId, friendship } = action.payload;
        state.searchResults = state.searchResults.map((user) =>
          user.id === friendId
            ? {
                ...user,
                friendship_id: friendship?.id || user.friendship_id,
                friendship_status: 'pending',
                requester_id: friendship?.user_id || user.requester_id,
              }
            : user
        );
      })
      .addCase(sendFriendRequest.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })
      .addCase(respondToFriendRequest.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(respondToFriendRequest.fulfilled, (state, action) => {
        state.actionLoading = false;
        const { id, friend_id, status } = action.payload;
        state.searchResults = state.searchResults.map((user) =>
          user.friendship_id === id || user.id === friend_id
            ? { ...user, friendship_status: status }
            : user
        );
      })
      .addCase(respondToFriendRequest.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      })
      .addCase(removeFriend.fulfilled, (state, action) => {
        const { id, friend_id } = action.payload;
        state.searchResults = state.searchResults.map((user) =>
          user.friendship_id === id || user.id === friend_id
            ? { ...user, friendship_id: null, friendship_status: null, requester_id: null }
            : user
        );
      });
  },
});

export const {
  setOnlineUserIds,
  setUserPresence,
  clearFriendSearch,
  clearFriendsError,
  resetFriendsState,
} = friendsSlice.actions;

export default friendsSlice.reducer;
