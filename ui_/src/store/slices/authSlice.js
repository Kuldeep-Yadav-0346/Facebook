import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import AuthApiClient from '../../service/authApiClient';

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const res = await AuthApiClient.getMe();
      return res?.data || res?.user || null;
    } catch (err) {
      return rejectWithValue(err?.message || 'Not authenticated');
    }
  }
);

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const res = await AuthApiClient.login({ email, password });
      return {
        user: res?.data || res?.user || null,
        message: res?.message || 'Login successful',
      };
    } catch (err) {
      return rejectWithValue({
        message: err?.message || 'Invalid email or password',
        fieldErrors: err?.fieldErrors || null,
      });
    }
  }
);

export const signupUser = createAsyncThunk(
  'auth/signupUser',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await AuthApiClient.signup(payload);
      let user = null;
      try {
        const meRes = await AuthApiClient.getMe();
        user = meRes?.data || meRes?.user || null;
      } catch {
        user = {
          id: res?.userId,
          username: payload.username,
          name: payload.name,
          email: payload.email,
          bio: payload.bio || null,
          avatar_url: payload.avatar_url || null,
          cover_url: payload.cover_url || null,
          is_private: Boolean(payload.is_private),
        };
      }
      return {
        user,
        message: res?.message || 'Account created successfully',
        emailverify: res?.emailverify || null,
      };
    } catch (err) {
      return rejectWithValue({
        message: err?.message || 'Unable to create account',
        fieldErrors: err?.fieldErrors || null,
      });
    }
  }
);

export const logoutUser = createAsyncThunk('auth/logoutUser', async () => {
  try {
    await AuthApiClient.logout();
  } catch {
    // Always clear client session even if server logout fails
  }
  return true;
});

const initialState = {
  user: null,
  isAuthenticated: false,
  initialized: false,
  loading: false,
  error: null,
  fieldErrors: null,
  lastMessage: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
      state.fieldErrors = null;
    },
    forceLogout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.initialized = true;
      state.loading = false;
      state.error = 'Your session expired. Please sign in again.';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.user = action.payload;
        state.isAuthenticated = Boolean(action.payload?.id);
        state.error = null;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.loading = false;
        state.initialized = true;
        state.user = null;
        state.isAuthenticated = false;
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.fieldErrors = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.user = action.payload.user;
        state.isAuthenticated = Boolean(action.payload.user);
        state.lastMessage = action.payload.message;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Unable to sign in';
        state.fieldErrors = action.payload?.fieldErrors || null;
      })
      .addCase(signupUser.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.fieldErrors = null;
      })
      .addCase(signupUser.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.user = action.payload.user;
        state.isAuthenticated = Boolean(action.payload.user);
        state.lastMessage = action.payload.message;
        state.error = null;
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Unable to create account';
        state.fieldErrors = action.payload?.fieldErrors || null;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.initialized = true;
        state.loading = false;
        state.error = null;
        state.fieldErrors = null;
        state.lastMessage = null;
      });
  },
});

export const { clearAuthError, forceLogout } = authSlice.actions;

export const selectAuthUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectAuthInitialized = (state) => state.auth.initialized;
export const selectAuthLoading = (state) => state.auth.loading;
export const selectAuthError = (state) => state.auth.error;

export default authSlice.reducer;
