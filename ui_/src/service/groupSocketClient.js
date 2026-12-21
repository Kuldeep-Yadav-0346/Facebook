import { io } from 'socket.io-client';
import { getBackendOrigin } from '../api/AxiosClient';

let socketInstance = null;
let currentJoinedGroupId = null;

const resolveSocketNamespaceUrl = () => {
  const configured = process.env.REACT_APP_SOCKET_URL?.trim();
  if (configured) {
    return `${configured.replace(/\/$/, '')}/groups`;
  }
  const backendOrigin = getBackendOrigin();
  if (backendOrigin) {
    return `${backendOrigin}/groups`;
  }
  return 'http://localhost:3000/groups';
};

const groupSocketClient = {
  connect: () => {
    if (socketInstance) {
      if (!socketInstance.connected) {
        socketInstance.connect();
      }
      return socketInstance;
    }

    socketInstance = io(resolveSocketNamespaceUrl(), {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1200,
    });

    socketInstance.on('connect', () => {
      if (currentJoinedGroupId) {
        socketInstance.emit('join_group', { groupId: currentJoinedGroupId });
      }
    });

    return socketInstance;
  },

  disconnect: () => {
    currentJoinedGroupId = null;
    if (socketInstance) {
      socketInstance.disconnect();
      socketInstance = null;
    }
  },

  getSocket: () => socketInstance,

  joinGroup: (groupId) => {
    if (!groupId) return;
    currentJoinedGroupId = groupId;
    if (socketInstance?.connected) {
      socketInstance.emit('join_group', { groupId });
    }
  },

  leaveGroup: (groupId) => {
    if (!groupId) return;
    if (currentJoinedGroupId === groupId) {
      currentJoinedGroupId = null;
    }
    if (socketInstance?.connected) {
      socketInstance.emit('leave_group', { groupId });
    }
  },

  emitTyping: (groupId, isTyping) => {
    if (!groupId || !socketInstance?.connected) return;
    socketInstance.emit('typing', { groupId, isTyping: Boolean(isTyping) });
  },
};

export default groupSocketClient;
