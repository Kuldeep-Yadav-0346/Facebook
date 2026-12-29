import { createSlice } from '@reduxjs/toolkit';
import { applyThemeToDocument, readStoredThemeConfig } from '../themes';

const storedTheme = readStoredThemeConfig();
applyThemeToDocument(storedTheme.themeId, storedTheme.blinkColorId);

const initialState = {
  notifications: [],
  hasUnreadNotification: false,
  toasts: [],
  globalSearch: '',
  createGroupModalOpen: false,
  selectedNetworkNode: null,
  themeId: storedTheme.themeId,
  blinkColorId: storedTheme.blinkColorId,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    addNotification: (state, action) => {
      const payload =
        typeof action.payload === 'string'
          ? { text: action.payload, type: 'info' }
          : action.payload;
      const id =
        payload.id ||
        `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const entry = {
        id,
        text: payload.text,
        type: payload.type || 'info',
        time:
          payload.time ||
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };
      state.notifications.unshift(entry);
      if (state.notifications.length > 25) {
        state.notifications.length = 25;
      }
      state.hasUnreadNotification = true;

      if (payload.toast !== false) {
        state.toasts.push(entry);
        if (state.toasts.length > 4) {
          state.toasts.shift();
        }
      }
    },
    dismissToast: (state, action) => {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    markNotificationsRead: (state) => {
      state.hasUnreadNotification = false;
      state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
    },
    clearNotifications: (state) => {
      state.notifications = [];
      state.hasUnreadNotification = false;
    },
    setGlobalSearch: (state, action) => {
      state.globalSearch = action.payload;
    },
    openCreateGroupModal: (state) => {
      state.createGroupModalOpen = true;
    },
    closeCreateGroupModal: (state) => {
      state.createGroupModalOpen = false;
    },
    setSelectedNetworkNode: (state, action) => {
      state.selectedNetworkNode = action.payload;
    },
    setThemeSettings: (state, action) => {
      const nextThemeId = action.payload?.themeId || state.themeId;
      const nextBlinkId = action.payload?.blinkColorId || state.blinkColorId;
      state.themeId = nextThemeId;
      state.blinkColorId = nextBlinkId;
      applyThemeToDocument(nextThemeId, nextBlinkId);
    },
  },
});

export const {
  addNotification,
  dismissToast,
  markNotificationsRead,
  clearNotifications,
  setGlobalSearch,
  openCreateGroupModal,
  closeCreateGroupModal,
  setSelectedNetworkNode,
  setThemeSettings,
} = uiSlice.actions;

export default uiSlice.reducer;
