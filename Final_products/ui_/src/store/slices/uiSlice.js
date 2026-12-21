import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  notifications: [],
  toasts: [],
  globalSearch: '',
  createGroupModalOpen: false,
  selectedNetworkNode: null,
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
      const id = payload.id || `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const entry = {
        id,
        text: payload.text,
        type: payload.type || 'info',
        time: payload.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };
      state.notifications.unshift(entry);
      if (state.notifications.length > 25) {
        state.notifications.length = 25;
      }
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
    clearNotifications: (state) => {
      state.notifications = [];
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
  },
});

export const {
  addNotification,
  dismissToast,
  clearNotifications,
  setGlobalSearch,
  openCreateGroupModal,
  closeCreateGroupModal,
  setSelectedNetworkNode,
} = uiSlice.actions;

export default uiSlice.reducer;
