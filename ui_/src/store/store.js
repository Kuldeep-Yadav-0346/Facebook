import { combineReducers, configureStore } from '@reduxjs/toolkit';
import authReducer, { forceLogout, logoutUser } from './slices/authSlice';
import friendsReducer from './slices/friendsSlice';
import groupMessagesReducer from './slices/groupMessagesSlice';
import groupsReducer from './slices/groupsSlice';
import postsReducer from './slices/postsSlice';
import sparkReducer from './slices/sparkSlice';
import uiReducer from './slices/uiSlice';

const appReducer = combineReducers({
  auth: authReducer,
  posts: postsReducer,
  friends: friendsReducer,
  groups: groupsReducer,
  groupMessages: groupMessagesReducer,
  spark: sparkReducer,
  ui: uiReducer,
});

const rootReducer = (state, action) => {
  if (action.type === logoutUser.fulfilled.type || action.type === forceLogout.type) {
    // Preserve auth state transition (with initialized: true) and wipe user-scoped data
    const nextAuthState = authReducer(state?.auth, action);
    return {
      ...appReducer(undefined, { type: '@@RESET' }),
      auth: nextAuthState,
    };
  }
  return appReducer(state, action);
};

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: true,
    }),
  devTools: process.env.NODE_ENV !== 'production',
});

export default store;
