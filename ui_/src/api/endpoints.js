export const API_ENDPOINTS = {
  AUTH: {
    SIGNUP: '/user/auth/signup',
    LOGIN: '/user/auth/login',
    LOGOUT: '/user/auth/logout',
    ME: '/user/auth/me',
    UPDATE_PROFILE: '/user/profile',
    UPLOAD_AVATAR: '/user/profile/avatar',
  },
  POSTS: {
    GET_ALL: '/users/post',
    GET_USER_POSTS: '/user/post',
    CREATE: '/user/create/post',
    DELETE: (postId) => `/user/post/${encodeURIComponent(postId)}`,
    SEARCH: '/user/search/post',
    UPDATE: '/user/update/post',
  },
  COMMENTS: {
    LIST: (postId) => `/user/comment/${encodeURIComponent(postId)}`,
    CREATE: '/user/comment',
    DELETE: '/user/delete/comment',
    UPDATE: '/user/update/comment',
  },
  LIKES: {
    LIKE: '/user/like/post',
    DISLIKE: '/user/dislike/post',
    ALL_LIKED: '/user/all/liked/post',
  },
  FRIENDS: {
    ADD: '/user/add/friend',
    LIST: '/user/friends',
    DELETE: '/user/delete/friend',
    UPDATE: '/user/update/friend',
    SEARCH: '/user/search/friend',
  },
  GROUPS: {
    CREATE: '/groups/user/create/group',
    JOIN: '/groups/user/join/group',
    EXIT: '/groups/user/exits/group',
    DELETE: '/groups/user/delete/group',
    UPDATE: '/groups/user/update/group',
    MY_GROUPS: '/groups/user/groups',
    DETAILS: (groupId) => `/groups/user/group/${encodeURIComponent(groupId)}`,
    SEARCH: '/groups/user/groups/search',
  },
  GROUP_MEMBERS: {
    LIST: (groupId) => `/groups/user/group/${encodeURIComponent(groupId)}/member`,
    PENDING_REQUESTS: (groupId) =>
      `/groups/user/group/${encodeURIComponent(groupId)}/member/requests`,
    REQUEST_JOIN: (groupId) =>
      `/groups/user/group/${encodeURIComponent(groupId)}/member/request`,
    ADD: (groupId) => `/groups/user/group/${encodeURIComponent(groupId)}/member/add`,
    REMOVE: (groupId, memberId) =>
      `/groups/user/group/${encodeURIComponent(groupId)}/member/${encodeURIComponent(memberId)}`,
    UPDATE_ROLE: (groupId, memberId) =>
      `/groups/user/group/${encodeURIComponent(groupId)}/member/${encodeURIComponent(memberId)}/role`,
    HANDLE_REQUEST: (groupId, requestId) =>
      `/groups/user/group/${encodeURIComponent(groupId)}/member/requests/${encodeURIComponent(requestId)}`,
  },
  GROUP_MESSAGES: {
    SEND: '/group-messages/member/send/message',
    DELETE: '/group-messages/member/delete/message',
    EDIT: '/group-messages/member/edit/message',
    TAG: '/group-messages/member/@/member',
    LIST: (groupId) => `/group-messages/group/${encodeURIComponent(groupId)}/messages`,
    ACTIVITY: (groupId) => `/group-messages/group/${encodeURIComponent(groupId)}/activity`,
    CLEANUP_INACTIVE: '/group-messages/admin/cleanup-inactive',
  },
  SPARKS: {
    LIST: '/sparks',
    USER: (userId) => `/sparks/user/${encodeURIComponent(userId)}`,
    UPLOAD: '/sparks/upload',
    DELETE: (sparkId) => `/sparks/${encodeURIComponent(sparkId)}`,
    LIKE: (sparkId) => `/sparks/${encodeURIComponent(sparkId)}/like`,
    COMMENTS: (sparkId) => `/sparks/${encodeURIComponent(sparkId)}/comments`,
    DELETE_COMMENT: (sparkId, commentId) =>
      `/sparks/${encodeURIComponent(sparkId)}/comments/${encodeURIComponent(commentId)}`,
    SHARE: (sparkId) => `/sparks/${encodeURIComponent(sparkId)}/share`,
    TAGS: (sparkId) => `/sparks/${encodeURIComponent(sparkId)}/tags`,
  },
};

export const APP_ROUTES = {
  ROOT: '/',
  AUTH: '/auth',
  LOGIN: '/login',
  SIGNUP: '/signup',
  FEED: '/feed',
  FRIENDS: '/friends',
  SPARK: '/spark',
  GROUPS: '/groups',
  GROUP_DETAIL: (groupId = ':groupId') => `/groups/${groupId}`,
  MESSAGES: '/messages',
  PROFILE: '/profile',
  SETTINGS: '/settings',
};
