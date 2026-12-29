import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import SparkApiClient from '../../service/SparkApiClient';
import { updateUserProfile } from './authSlice';

const normalizeSpark = (raw) => ({
  id: raw.id,
  user_id: raw.user_id,
  authorName: raw.author_name || raw.authorName || 'Member',
  authorUsername: raw.author_username || raw.authorUsername || 'member',
  authorAvatarUrl: raw.author_avatar_url || raw.authorAvatarUrl || null,
  caption: raw.caption || '',
  musicLabel: raw.music_label || raw.musicLabel || 'Original Spark',
  mediaType: raw.media_type || raw.mediaType || 'video',
  mediaUrl: raw.media_url || raw.mediaUrl || '',
  likesCount: Number(raw.likes_count ?? raw.likesCount ?? 0),
  commentsCount: Number(raw.comments_count ?? raw.commentsCount ?? 0),
  sharesCount: Number(raw.shares_count ?? raw.sharesCount ?? 0),
  likedByMe: Boolean(raw.liked_by_me ?? raw.likedByMe),
  taggedUsers: Array.isArray(raw.tagged_users)
    ? raw.tagged_users
    : Array.isArray(raw.taggedUsers)
    ? raw.taggedUsers
    : [],
  createdAt: raw.created_at || raw.createdAt || new Date().toISOString(),
});

export const fetchAllSparks = createAsyncThunk(
  'spark/fetchAllSparks',
  async ({ limit = 30, offset = 0 } = {}, { rejectWithValue }) => {
    try {
      const res = await SparkApiClient.getAllSparks({ limit, offset });
      const rows = Array.isArray(res?.data) ? res.data : [];
      return rows.map(normalizeSpark);
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to load Sparks');
    }
  }
);

export const uploadSpark = createAsyncThunk(
  'spark/uploadSpark',
  async ({ file, caption, music_label, taggedUserIds }, { rejectWithValue }) => {
    try {
      const res = await SparkApiClient.uploadSpark({
        file,
        caption,
        music_label,
        taggedUserIds,
      });
      return normalizeSpark(res?.data);
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to upload Spark');
    }
  }
);

export const deleteSpark = createAsyncThunk(
  'spark/deleteSpark',
  async (sparkId, { rejectWithValue }) => {
    try {
      await SparkApiClient.deleteSpark(sparkId);
      return sparkId;
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to delete Spark');
    }
  }
);

export const toggleLikeSpark = createAsyncThunk(
  'spark/toggleLikeSpark',
  async (sparkId, { rejectWithValue }) => {
    try {
      const res = await SparkApiClient.toggleLikeSpark(sparkId);
      return {
        sparkId,
        liked: Boolean(res?.data?.liked),
        likesCount: Number(res?.data?.likes_count ?? 0),
      };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to update Spark like');
    }
  }
);

export const fetchSparkComments = createAsyncThunk(
  'spark/fetchSparkComments',
  async (sparkId, { rejectWithValue }) => {
    try {
      const res = await SparkApiClient.getSparkComments(sparkId);
      const rows = Array.isArray(res?.data) ? res.data : [];
      return {
        sparkId,
        comments: rows.map((c) => ({
          id: c.id,
          spark_id: c.spark_id,
          user_id: c.user_id,
          authorUsername: c.author_username || 'member',
          authorName: c.author_name || 'Member',
          authorAvatarUrl: c.author_avatar_url || null,
          content: c.content,
          created_at: c.created_at,
        })),
      };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to load comments');
    }
  }
);

export const addSparkComment = createAsyncThunk(
  'spark/addSparkComment',
  async ({ sparkId, content, parent_comment_id = null }, { rejectWithValue }) => {
    try {
      const res = await SparkApiClient.addSparkComment(sparkId, {
        content,
        parent_comment_id,
      });
      const c = res?.data;
      return {
        sparkId,
        comment: {
          id: c.id,
          spark_id: c.spark_id,
          user_id: c.user_id,
          authorUsername: c.author_username || 'you',
          authorName: c.author_name || 'You',
          authorAvatarUrl: c.author_avatar_url || null,
          content: c.content,
          created_at: c.created_at,
        },
      };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to post comment');
    }
  }
);

export const deleteSparkComment = createAsyncThunk(
  'spark/deleteSparkComment',
  async ({ sparkId, commentId }, { rejectWithValue }) => {
    try {
      await SparkApiClient.deleteSparkComment(sparkId, commentId);
      return { sparkId, commentId };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to delete comment');
    }
  }
);

export const shareSpark = createAsyncThunk(
  'spark/shareSpark',
  async ({ sparkId, sharedToUserId = null }, { rejectWithValue }) => {
    try {
      const res = await SparkApiClient.shareSpark(sparkId, { sharedToUserId });
      return {
        sparkId,
        sharesCount: Number(res?.data?.shares_count ?? 0),
        message: res?.message,
      };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to share Spark');
    }
  }
);

export const tagFriendsOnSpark = createAsyncThunk(
  'spark/tagFriendsOnSpark',
  async ({ sparkId, taggedUserIds }, { rejectWithValue }) => {
    try {
      const res = await SparkApiClient.tagFriendsOnSpark(sparkId, taggedUserIds);
      return {
        sparkId,
        taggedUsers: Array.isArray(res?.data?.tagged_users)
          ? res.data.tagged_users
          : [],
      };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to tag friends');
    }
  }
);

const initialState = {
  reels: [],
  bookmarkedIds: [],
  commentsBySparkId: {},
  loading: false,
  uploading: false,
  error: null,
};

const sparkSlice = createSlice({
  name: 'spark',
  initialState,
  reducers: {
    toggleBookmarkSpark: (state, action) => {
      const sparkId = action.payload;
      if (state.bookmarkedIds.includes(sparkId)) {
        state.bookmarkedIds = state.bookmarkedIds.filter((id) => id !== sparkId);
      } else {
        state.bookmarkedIds.push(sparkId);
      }
    },
    clearSparkError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllSparks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllSparks.fulfilled, (state, action) => {
        state.loading = false;
        state.reels = action.payload;
      })
      .addCase(fetchAllSparks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(uploadSpark.pending, (state) => {
        state.uploading = true;
        state.error = null;
      })
      .addCase(uploadSpark.fulfilled, (state, action) => {
        state.uploading = false;
        state.reels.unshift(action.payload);
      })
      .addCase(uploadSpark.rejected, (state, action) => {
        state.uploading = false;
        state.error = action.payload;
      })
      .addCase(deleteSpark.fulfilled, (state, action) => {
        const sparkId = action.payload;
        state.reels = state.reels.filter((r) => r.id !== sparkId);
        delete state.commentsBySparkId[sparkId];
      })
      .addCase(toggleLikeSpark.fulfilled, (state, action) => {
        const { sparkId, liked, likesCount } = action.payload;
        const target = state.reels.find((r) => r.id === sparkId);
        if (target) {
          target.likedByMe = liked;
          target.likesCount = likesCount;
        }
      })
      .addCase(fetchSparkComments.fulfilled, (state, action) => {
        const { sparkId, comments } = action.payload;
        state.commentsBySparkId[sparkId] = comments;
      })
      .addCase(addSparkComment.fulfilled, (state, action) => {
        const { sparkId, comment } = action.payload;
        if (!state.commentsBySparkId[sparkId]) {
          state.commentsBySparkId[sparkId] = [];
        }
        state.commentsBySparkId[sparkId].push(comment);
        const target = state.reels.find((r) => r.id === sparkId);
        if (target) {
          target.commentsCount += 1;
        }
      })
      .addCase(deleteSparkComment.fulfilled, (state, action) => {
        const { sparkId, commentId } = action.payload;
        if (state.commentsBySparkId[sparkId]) {
          state.commentsBySparkId[sparkId] = state.commentsBySparkId[sparkId].filter(
            (c) => c.id !== commentId
          );
        }
        const target = state.reels.find((r) => r.id === sparkId);
        if (target) {
          target.commentsCount = Math.max(0, target.commentsCount - 1);
        }
      })
      .addCase(shareSpark.fulfilled, (state, action) => {
        const { sparkId, sharesCount } = action.payload;
        const target = state.reels.find((r) => r.id === sparkId);
        if (target) {
          target.sharesCount = sharesCount;
        }
      })
      .addCase(tagFriendsOnSpark.fulfilled, (state, action) => {
        const { sparkId, taggedUsers } = action.payload;
        const target = state.reels.find((r) => r.id === sparkId);
        if (target) {
          target.taggedUsers = taggedUsers;
        }
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        const updated = action.payload?.user;
        if (!updated?.id) return;
        state.reels.forEach((reel) => {
          if (reel.user_id === updated.id) {
            reel.authorName = updated.name;
            reel.authorAvatarUrl = updated.avatar_url || null;
          }
          if (Array.isArray(reel.taggedUsers)) {
            reel.taggedUsers.forEach((u) => {
              if (u.id === updated.id) {
                u.name = updated.name;
                u.avatar_url = updated.avatar_url || null;
              }
            });
          }
        });
        Object.values(state.commentsBySparkId).forEach((list) => {
          list.forEach((c) => {
            if (c.user_id === updated.id) {
              c.authorName = updated.name;
              c.authorAvatarUrl = updated.avatar_url || null;
            }
          });
        });
      });
  },
});

export const { toggleBookmarkSpark, clearSparkError } = sparkSlice.actions;

export default sparkSlice.reducer;
