import { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { APP_ROUTES } from '../../api/endpoints';
import groupSocketClient from '../../service/groupSocketClient';
import { logoutUser, selectAuthUser } from '../../store/slices/authSlice';
import {
  fetchAllFriendBuckets,
  setOnlineUserIds,
  setUserPresence,
} from '../../store/slices/friendsSlice';
import {
  receiveSocketMessage,
  receiveSocketMessageDeleted,
  receiveSocketMessageUpdated,
  receiveUserTyping,
  socketConnectionChanged,
} from '../../store/slices/groupMessagesSlice';
import { fetchUserGroups, searchGroups } from '../../store/slices/groupsSlice';
import {
  fetchAllPosts,
  fetchLikedPosts,
  setActiveHashtag,
} from '../../store/slices/postsSlice';
import {
  addNotification,
  clearNotifications,
  openCreateGroupModal,
  setGlobalSearch,
} from '../../store/slices/uiSlice';
import BottomDock from '../BottomDock/BottomDock';
import CreateGroupModal from '../GroupsPanel/CreateGroupModal';
import Navbar from '../Navbar/Navbar';
import ProfileSidebar from '../ProfileSidebar/ProfileSidebar';
import NetworkBackdrop from './NetworkBackdrop';
import ToastContainer from './ToastContainer';
import './AppLayout.css';

export default function AppLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const user = useSelector(selectAuthUser);
  const posts = useSelector((state) => state.posts.items);
  const activeHashtag = useSelector((state) => state.posts.activeHashtag);
  const acceptedFriends = useSelector((state) => state.friends.accepted);
  const pendingRequests = useSelector((state) => state.friends.pending);
  const onlineUserIds = useSelector((state) => state.friends.onlineUserIds);
  const myGroups = useSelector((state) => state.groups.myGroups);
  const notifications = useSelector((state) => state.ui.notifications);
  const globalSearch = useSelector((state) => state.ui.globalSearch);

  useEffect(() => {
    dispatch(fetchAllPosts());
    dispatch(fetchLikedPosts(user?.id));
    dispatch(fetchAllFriendBuckets());
    dispatch(fetchUserGroups());
    dispatch(searchGroups({ q: '' }));
  }, [dispatch, user?.id]);

  useEffect(() => {
    const socket = groupSocketClient.connect();

    const handleConnect = () => {
      dispatch(socketConnectionChanged(true));
      socket.emit('get_online_users');
    };
    const handleDisconnect = () => {
      dispatch(socketConnectionChanged(false));
      if (user?.id) {
        dispatch(setUserPresence({ userId: user.id, isOnline: false }));
      }
    };
    const handleOnlineUsers = (payload) => {
      dispatch(setOnlineUserIds(payload?.userIds || []));
    };
    const handleUserPresence = (payload) => {
      dispatch(setUserPresence(payload));
    };
    const handleNewMessage = (payload) => dispatch(receiveSocketMessage(payload));
    const handleUpdatedMessage = (payload) =>
      dispatch(receiveSocketMessageUpdated(payload));
    const handleDeletedMessage = (payload) =>
      dispatch(receiveSocketMessageDeleted(payload));
    const handleUserTyping = (payload) => dispatch(receiveUserTyping(payload));
    const handleSocketError = (payload) => {
      if (payload?.message) {
        dispatch(addNotification({ text: payload.message, type: 'error' }));
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('online_users', handleOnlineUsers);
    socket.on('user_presence', handleUserPresence);
    socket.on('new_message', handleNewMessage);
    socket.on('message_updated', handleUpdatedMessage);
    socket.on('message_deleted', handleDeletedMessage);
    socket.on('user_typing', handleUserTyping);
    socket.on('socket_error', handleSocketError);

    if (socket.connected) {
      dispatch(socketConnectionChanged(true));
      socket.emit('get_online_users');
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('online_users', handleOnlineUsers);
      socket.off('user_presence', handleUserPresence);
      socket.off('new_message', handleNewMessage);
      socket.off('message_updated', handleUpdatedMessage);
      socket.off('message_deleted', handleDeletedMessage);
      socket.off('user_typing', handleUserTyping);
      socket.off('socket_error', handleSocketError);
      groupSocketClient.disconnect();
      dispatch(socketConnectionChanged(false));
    };
  }, [dispatch, user?.id]);

  const trendingHashtags = useMemo(() => {
    const counts = new Map();
    posts.forEach((post) => {
      const text = `${post.title || ''} ${post.post_body || ''}`;
      const matches = text.match(/#[a-zA-Z0-9_]+/g) || [];
      matches.forEach((tag) => {
        const key = tag.toLowerCase();
        counts.set(key, {
          tag: counts.get(key)?.tag || tag,
          count: (counts.get(key)?.count || 0) + 1,
        });
      });
    });
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [posts]);

  const myPostsCount = useMemo(
    () => posts.filter((p) => p.user_id === user?.id).length,
    [posts, user?.id]
  );

  const activeTab = useMemo(() => {
    if (location.pathname.startsWith('/friends')) return 'friends';
    if (location.pathname.startsWith('/groups')) return 'groups';
    if (location.pathname.startsWith('/messages')) return 'messages';
    if (location.pathname.startsWith('/profile')) return 'profile';
    return 'feed';
  }, [location.pathname]);

  const handleSelectDockTab = (tabId) => {
    if (tabId === 'feed') navigate(APP_ROUTES.FEED);
    else if (tabId === 'friends') navigate(APP_ROUTES.FRIENDS);
    else if (tabId === 'create') {
      navigate(APP_ROUTES.FEED, { state: { focusComposer: Date.now() } });
    } else if (tabId === 'groups') navigate(APP_ROUTES.GROUPS);
    else if (tabId === 'messages') navigate(APP_ROUTES.MESSAGES);
  };

  const handleLogout = async () => {
    groupSocketClient.disconnect();
    await dispatch(logoutUser());
    navigate(APP_ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="sm-app-shell">
      <NetworkBackdrop intensity="default" />

      <Navbar
        user={user}
        searchQuery={globalSearch}
        onSearchChange={(val) => dispatch(setGlobalSearch(val))}
        notifications={notifications}
        onClearNotifications={() => dispatch(clearNotifications())}
        onLogout={handleLogout}
        onNavigateFeed={() => navigate(APP_ROUTES.FEED)}
        onNavigateProfile={() => navigate(APP_ROUTES.PROFILE)}
      />

      <main className="sm-app-workspace">
        <div className="sm-left-col">
          <ProfileSidebar
            user={user}
            stats={{
              friendsCount: acceptedFriends.length,
              groupsCount: myGroups.length,
              postsCount: myPostsCount,
            }}
            onlineFriends={acceptedFriends}
            onlineUserIds={onlineUserIds}
            trendingHashtags={trendingHashtags}
            activeHashtag={activeHashtag}
            onSelectHashtag={(tag) => {
              dispatch(setActiveHashtag(tag));
              if (!location.pathname.startsWith('/feed')) {
                navigate(APP_ROUTES.FEED);
              }
            }}
            onOpenCreateGroup={() => dispatch(openCreateGroupModal())}
            onSelectFriend={() => navigate(APP_ROUTES.FRIENDS)}
            onOpenProfile={() => navigate(APP_ROUTES.PROFILE)}
          />
        </div>

        <div className="sm-main-col">
          <Outlet />
        </div>
      </main>

      <BottomDock
        activeTab={activeTab}
        onSelectTab={handleSelectDockTab}
        unreadMessages={pendingRequests.length}
      />

      <CreateGroupModal />
      <ToastContainer />
    </div>
  );
}
