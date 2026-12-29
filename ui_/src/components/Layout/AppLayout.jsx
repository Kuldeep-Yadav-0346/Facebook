import { useEffect, useMemo, useState } from 'react';
import { Hash, Plus, Users, X } from 'lucide-react';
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
  markNotificationsRead,
  openCreateGroupModal,
  setGlobalSearch,
  setThemeSettings,
} from '../../store/slices/uiSlice';
import BottomDock from '../BottomDock/BottomDock';
import CreateGroupModal from '../GroupsPanel/CreateGroupModal';
import Navbar from '../Navbar/Navbar';
import ProfileSidebar from '../ProfileSidebar/ProfileSidebar';
import NetworkBackdrop from './NetworkBackdrop';
import ToastContainer from './ToastContainer';
import UserAvatar from './UserAvatar';
import './AppLayout.css';

export default function AppLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileHashtagsOpen, setMobileHashtagsOpen] = useState(false);

  const user = useSelector(selectAuthUser);
  const posts = useSelector((state) => state.posts.items);
  const activeHashtag = useSelector((state) => state.posts.activeHashtag);
  const acceptedFriends = useSelector((state) => state.friends.accepted);
  const pendingRequests = useSelector((state) => state.friends.pending);
  const onlineUserIds = useSelector((state) => state.friends.onlineUserIds);
  const myGroups = useSelector((state) => state.groups.myGroups);
  const socketConnected = useSelector((state) => state.groupMessages.socketConnected);
  const {
    notifications,
    hasUnreadNotification,
    globalSearch,
    themeId,
    blinkColorId,
  } = useSelector((state) => state.ui);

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
    if (location.pathname.startsWith('/spark')) return 'spark';
    if (location.pathname.startsWith('/groups')) return 'groups';
    if (location.pathname.startsWith('/messages')) return 'messages';
    if (location.pathname.startsWith('/profile')) return 'profile';
    return 'feed';
  }, [location.pathname]);

  const handleSelectDockTab = (tabId) => {
    if (tabId === 'feed') navigate(APP_ROUTES.FEED);
    else if (tabId === 'friends') navigate(APP_ROUTES.FRIENDS);
    else if (tabId === 'spark') navigate(APP_ROUTES.SPARK);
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

  const handleSelectHashtag = (tag) => {
    dispatch(setActiveHashtag(tag));
    setMobileHashtagsOpen(false);
    if (!location.pathname.startsWith('/feed')) {
      navigate(APP_ROUTES.FEED);
    }
  };

  return (
    <div className="sm-app-shell">
      <NetworkBackdrop intensity="default" />

      <Navbar
        user={user}
        isOnline={socketConnected}
        searchQuery={globalSearch}
        onSearchChange={(val) => dispatch(setGlobalSearch(val))}
        notifications={notifications}
        hasUnreadNotification={hasUnreadNotification}
        onMarkNotificationsRead={() => dispatch(markNotificationsRead())}
        onClearNotifications={() => dispatch(clearNotifications())}
        themeId={themeId}
        blinkColorId={blinkColorId}
        onApplyTheme={(cfg) => {
          dispatch(setThemeSettings(cfg));
          dispatch(addNotification({ text: 'Theme updated.', type: 'success', toast: true }));
        }}
        onLogout={handleLogout}
        onNavigateFeed={() => navigate(APP_ROUTES.FEED)}
        onNavigateProfile={() => navigate(APP_ROUTES.PROFILE)}
        onNavigateSettings={() => navigate(APP_ROUTES.SETTINGS)}
      />

      <main className="sm-app-workspace">
        {/* Mobile/Tablet Horizontal Quick Bar (leaves 100% width for content below) */}
        <div className="sm-mobile-quick-bar" aria-label="Quick navigation strip">
          <div className="sm-mobile-friends-strip">
            {acceptedFriends.length === 0 ? (
              <button
                type="button"
                className="sm-mobile-pill-btn"
                onClick={() => navigate(APP_ROUTES.FRIENDS)}
              >
                <Users size={14} />
                <span>Friends</span>
              </button>
            ) : (
              acceptedFriends.slice(0, 8).map((friend) => {
                const isOnline = onlineUserIds.includes(friend.friend_user_id);
                return (
                  <button
                    key={friend.friend_user_id || friend.id}
                    type="button"
                    className="sm-rail-avatar-btn"
                    title={`${friend.name || friend.username} (${isOnline ? 'Online' : 'Offline'})`}
                    onClick={() => navigate(APP_ROUTES.FRIENDS)}
                  >
                    <UserAvatar
                      name={friend.name || friend.username}
                      avatarUrl={friend.avatar_url}
                      size={30}
                      isOnline={isOnline}
                    />
                  </button>
                );
              })
            )}
          </div>

          <div className="sm-mobile-quick-actions">
            <button
              type="button"
              className={`sm-mobile-pill-btn ${activeHashtag || mobileHashtagsOpen ? 'is-active' : ''}`}
              aria-label="Trending Hashtags"
              onClick={() => setMobileHashtagsOpen((prev) => !prev)}
            >
              <Hash size={14} />
              <span>{activeHashtag ? activeHashtag.replace(/^#/, '') : 'Tags'}</span>
            </button>

            <button
              type="button"
              className="sm-mobile-pill-btn is-accent"
              aria-label="Create Group"
              onClick={() => dispatch(openCreateGroupModal())}
            >
              <Plus size={14} />
              <span>Group</span>
            </button>
          </div>

          {mobileHashtagsOpen && (
            <div className="sm-mobile-hashtags-popover" role="dialog" aria-label="Trending Hashtags">
              <div className="sm-popover-head">
                <span>Trending Hashtags</span>
                <button
                  type="button"
                  className="sm-popover-close"
                  aria-label="Close hashtags"
                  onClick={() => setMobileHashtagsOpen(false)}
                >
                  <X size={14} />
                </button>
              </div>
              {trendingHashtags.length === 0 ? (
                <p className="sm-popover-empty">Include #tags in posts to see topics.</p>
              ) : (
                <div className="sm-hashtags-pills">
                  {trendingHashtags.map((t) => {
                    const isActive = activeHashtag === t.tag;
                    return (
                      <button
                        key={t.tag}
                        type="button"
                        className={`sm-hashtag-pill-btn ${isActive ? 'is-active' : ''}`}
                        onClick={() => handleSelectHashtag(isActive ? null : t.tag)}
                      >
                        <Hash size={12} />
                        <span>{t.tag.replace(/^#/, '')}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Desktop Full Left Sidebar */}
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
            onSelectHashtag={handleSelectHashtag}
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
