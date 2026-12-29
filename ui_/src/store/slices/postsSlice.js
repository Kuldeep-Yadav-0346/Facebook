import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import CommentsApiClient from '../../service/CommentsApiClient';
import LikeApiClient from '../../service/LikeApiClient';
import PostApiClient from '../../service/postApiclient';
import { updateUserProfile } from './authSlice';

const normalizePost = (raw) => {
  const id = raw?.post_id || raw?.id;
  return {
    id,
    post_id: id,
    user_id: raw?.user_id,
    title: raw?.title || '',
    post_body: raw?.post_body ?? raw?.content ?? '',
    username: raw?.username || 'member',
    name: raw?.name || raw?.username || 'Soulmate Member',
    avatar_url: raw?.avatar_url || null,
    created_at: raw?.created_at || new Date().toISOString(),
    updated_at: raw?.updated_at || raw?.created_at || new Date().toISOString(),
  };
};

export const fetchAllPosts = createAsyncThunk(
  'posts/fetchAllPosts',
  async (_, { rejectWithValue }) => {
    try {
      const res = await PostApiClient.getAllPosts();
      const rows = Array.isArray(res?.user_posts)
        ? res.user_posts
        : Array.isArray(res?.posts)
        ? res.posts
        : Array.isArray(res?.data)
        ? res.data
        : [];
      return rows.map(normalizePost);
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to load feed posts');
    }
  }
);

export const fetchUserPosts = createAsyncThunk(
  'posts/fetchUserPosts',
  async (userId, { getState, rejectWithValue }) => {
    try {
      const res = await PostApiClient.getUserPosts(userId);
      const rows = Array.isArray(res?.user_posts) ? res.user_posts : [];
      return rows.map(normalizePost);
    } catch (err) {
      const all = getState()?.posts?.items || [];
      if (userId && all.length > 0) {
        return all.filter((p) => p.user_id === userId);
      }
      return rejectWithValue(err?.message || 'Failed to load user posts');
    }
  }
);

export const createPost = createAsyncThunk(
  'posts/createPost',
  async ({ user_id, title, post_body }, { getState, rejectWithValue }) => {
    try {
      const authUser = getState()?.auth?.user;
      const resolvedUserId = user_id || authUser?.id;
      const res = await PostApiClient.createPost({
        user_id: resolvedUserId,
        title,
        post_body,
      });
      const createdId = res?.post_id || res?.id || `local-${Date.now()}`;
      return normalizePost({
        post_id: createdId,
        user_id: resolvedUserId,
        title,
        post_body,
        username: authUser?.username,
        name: authUser?.name,
        avatar_url: authUser?.avatar_url,
        created_at: new Date().toISOString(),
      });
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to create post');
    }
  }
);

export const updatePost = createAsyncThunk(
  'posts/updatePost',
  async ({ post_id, title, post_body }, { rejectWithValue }) => {
    try {
      await PostApiClient.updatePost({ post_id, title, post_body });
      return { post_id, title, post_body, updated_at: new Date().toISOString() };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to update post');
    }
  }
);

export const deletePost = createAsyncThunk(
  'posts/deletePost',
  async (postId, { rejectWithValue }) => {
    try {
      await PostApiClient.deletePost(postId);
      return postId;
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to delete post');
    }
  }
);

export const searchPosts = createAsyncThunk(
  'posts/searchPosts',
  async (query, { getState, rejectWithValue }) => {
    try {
      const res = await PostApiClient.searchPosts(query);
      const rows = Array.isArray(res?.posts) ? res.posts : [];
      const state = getState();
      const existingById = new Map(
        (state?.posts?.items || []).map((p) => [p.id, p])
      );
      const authUser = state?.auth?.user;

      const enriched = rows.map((row) => {
        const normalized = normalizePost(row);
        const existing = existingById.get(normalized.id);
        if (existing) {
          return {
            ...normalized,
            username: existing.username,
            name: existing.name,
            avatar_url: existing.avatar_url,
          };
        }
        if (authUser && normalized.user_id === authUser.id) {
          return {
            ...normalized,
            username: authUser.username,
            name: authUser.name,
            avatar_url: authUser.avatar_url,
          };
        }
        return normalized;
      });

      return {
        query,
        results: enriched,
      };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to search posts');
    }
  }
);

export const fetchLikedPosts = createAsyncThunk(
  'posts/fetchLikedPosts',
  async (userId, { rejectWithValue }) => {
    try {
      const res = await LikeApiClient.getLikedPosts(userId);
      const rows = Array.isArray(res?.likedPosts) ? res.likedPosts : [];
      return rows.map((row) => ({
        post_id: row.post_id || row.id,
        ...normalizePost(row),
      }));
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to load liked posts');
    }
  }
);

export const likePost = createAsyncThunk(
  'posts/likePost',
  async (postId, { getState, rejectWithValue }) => {
    try {
      const userId = getState()?.auth?.user?.id;
      const res = await LikeApiClient.likePost({ post_id: postId, user_id: userId });
      return { postId, message: res?.message, likeId: res?.likeId };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to like post');
    }
  }
);

export const dislikePost = createAsyncThunk(
  'posts/dislikePost',
  async (postId, { getState, rejectWithValue }) => {
    try {
      const userId = getState()?.auth?.user?.id;
      const res = await LikeApiClient.dislikePost({ post_id: postId, user_id: userId });
      return { postId, message: res?.message };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to remove like');
    }
  }
);

export const fetchPostComments = createAsyncThunk(
  'posts/fetchPostComments',
  async (postId, { rejectWithValue }) => {
    try {
      const res = await CommentsApiClient.getPostComments(postId);
      const rows = Array.isArray(res?.comments) ? res.comments : [];
      return {
        postId,
        comments: rows.map((c) => ({
          id: c.id,
          post_id: c.post_id,
          parent_comment_id: c.parent_comment_id || null,
          user_id: c.user_id,
          authorUsername: c.authorUsername || 'member',
          authorName: c.authorName || c.authorUsername || 'Member',
          avatar_url: c.avatar_url || null,
          content: c.content,
          published_at: c.published_at,
        })),
      };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to load comments');
    }
  }
);

export const createComment = createAsyncThunk(
  'posts/createComment',
  async ({ post_id, content, parent_comment_id = null }, { getState, rejectWithValue }) => {
    try {
      const authUser = getState()?.auth?.user;
      const res = await CommentsApiClient.createComment({
        post_id,
        user_id: authUser?.id,
        content,
        parent_comment_id,
      });
      return {
        id: res?.comment_id || `comment-${Date.now()}`,
        post_id,
        parent_comment_id,
        user_id: authUser?.id,
        authorUsername: authUser?.username || 'you',
        authorName: authUser?.name || 'You',
        content,
        published_at: new Date().toISOString(),
      };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to post comment');
    }
  }
);

export const updateComment = createAsyncThunk(
  'posts/updateComment',
  async ({ post_id, comment_id, content }, { rejectWithValue }) => {
    try {
      await CommentsApiClient.updateComment({ comment_id, content });
      return { post_id, comment_id, content };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to update comment');
    }
  }
);

export const deleteComment = createAsyncThunk(
  'posts/deleteComment',
  async ({ post_id, comment_id }, { rejectWithValue }) => {
    try {
      await CommentsApiClient.deleteComment({ comment_id });
      return { post_id, comment_id };
    } catch (err) {
      return rejectWithValue(err?.message || 'Failed to delete comment');
    }
  }
);

const initialState = {
  items: [],
  userPosts: [],
  likedPosts: [],
  likedPostIds: [],
  likeCountsByPostId: {},
  commentsByPostId: {},
  searchResults: null,
  searchQuery: '',
  activeHashtag: null,
  loading: false,
  creating: false,
  searching: false,
  error: null,
};

const postsSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    setActiveHashtag: (state, action) => {
      state.activeHashtag = action.payload;
    },
    clearPostSearch: (state) => {
      state.searchResults = null;
      state.searchQuery = '';
    },
    clearPostsError: (state) => {
      state.error = null;
    },
    resetPostsState: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllPosts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllPosts.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchAllPosts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchUserPosts.fulfilled, (state, action) => {
        state.userPosts = action.payload;
      })
      .addCase(createPost.pending, (state) => {
        state.creating = true;
        state.error = null;
      })
      .addCase(createPost.fulfilled, (state, action) => {
        state.creating = false;
        state.items.unshift(action.payload);
        state.userPosts.unshift(action.payload);
      })
      .addCase(createPost.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload;
      })
      .addCase(updatePost.fulfilled, (state, action) => {
        const { post_id, title, post_body, updated_at } = action.payload;
        const applyUpdate = (list) => {
          const target = list.find((p) => p.id === post_id);
          if (target) {
            if (title !== undefined) target.title = title;
            if (post_body !== undefined) target.post_body = post_body;
            target.updated_at = updated_at;
          }
        };
        applyUpdate(state.items);
        applyUpdate(state.userPosts);
        if (state.searchResults) applyUpdate(state.searchResults);
      })
      .addCase(deletePost.fulfilled, (state, action) => {
        const id = action.payload;
        state.items = state.items.filter((p) => p.id !== id);
        state.userPosts = state.userPosts.filter((p) => p.id !== id);
        if (state.searchResults) {
          state.searchResults = state.searchResults.filter((p) => p.id !== id);
        }
        delete state.commentsByPostId[id];
      })
      .addCase(searchPosts.pending, (state) => {
        state.searching = true;
      })
      .addCase(searchPosts.fulfilled, (state, action) => {
        state.searching = false;
        state.searchQuery = action.payload.query;
        state.searchResults = action.payload.results;
      })
      .addCase(searchPosts.rejected, (state, action) => {
        state.searching = false;
        state.error = action.payload;
      })
      .addCase(fetchLikedPosts.fulfilled, (state, action) => {
        state.likedPosts = action.payload;
        state.likedPostIds = action.payload.map((p) => p.post_id);
      })
      .addCase(likePost.fulfilled, (state, action) => {
        const { postId } = action.payload;
        if (!state.likedPostIds.includes(postId)) {
          state.likedPostIds.push(postId);
          state.likeCountsByPostId[postId] = (state.likeCountsByPostId[postId] || 0) + 1;
        }
      })
      .addCase(dislikePost.fulfilled, (state, action) => {
        const { postId } = action.payload;
        if (state.likedPostIds.includes(postId)) {
          state.likedPostIds = state.likedPostIds.filter((id) => id !== postId);
          state.likeCountsByPostId[postId] = Math.max(
            0,
            (state.likeCountsByPostId[postId] || 1) - 1
          );
        }
      })
      .addCase(fetchPostComments.fulfilled, (state, action) => {
        const { postId, comments } = action.payload;
        state.commentsByPostId[postId] = comments;
      })
      .addCase(createComment.fulfilled, (state, action) => {
        const comment = action.payload;
        if (!state.commentsByPostId[comment.post_id]) {
          state.commentsByPostId[comment.post_id] = [];
        }
        state.commentsByPostId[comment.post_id].push(comment);
      })
      .addCase(updateComment.fulfilled, (state, action) => {
        const { post_id, comment_id, content } = action.payload;
        const list = state.commentsByPostId[post_id];
        if (!list) return;
        const target = list.find((c) => c.id === comment_id);
        if (target) target.content = content;
      })
      .addCase(deleteComment.fulfilled, (state, action) => {
        const { post_id, comment_id } = action.payload;
        if (!state.commentsByPostId[post_id]) return;
        state.commentsByPostId[post_id] = state.commentsByPostId[post_id].filter(
          (c) => c.id !== comment_id && c.parent_comment_id !== comment_id
        );
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        const updated = action.payload?.user;
        if (!updated?.id) return;
        const patchPost = (p) => {
          if (p.user_id === updated.id) {
            p.name = updated.name;
            p.avatar_url = updated.avatar_url || null;
          }
        };
        state.items.forEach(patchPost);
        state.userPosts.forEach(patchPost);
        state.likedPosts.forEach(patchPost);
        if (state.searchResults) state.searchResults.forEach(patchPost);
        Object.values(state.commentsByPostId).forEach((comments) => {
          comments.forEach((c) => {
            if (c.user_id === updated.id) {
              c.authorName = updated.name;
              c.avatar_url = updated.avatar_url || null;
            }
          });
        });
      });
  },
});

export const {
  setActiveHashtag,
  clearPostSearch,
  clearPostsError,
  resetPostsState,
} = postsSlice.actions;

export default postsSlice.reducer;
