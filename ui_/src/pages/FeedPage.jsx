import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router';
import { APP_ROUTES } from '../api/endpoints';
import Feed from '../components/Feed/Feed';
import GroupsPanel from '../components/GroupsPanel/GroupsPanel';
import NetworkGraph from '../components/NetworkGraph/NetworkGraph';
import PostComposer from '../components/PostComposer/PostComposer';
import groupSocketClient from '../service/groupSocketClient';
import { selectAuthUser } from '../store/slices/authSlice';
import {
  deleteGroupMessage,
  editGroupMessage,
  fetchGroupMessages,
  sendGroupMessage,
  sendTaggedGroupMessage,
} from '../store/slices/groupMessagesSlice';
import {
  exitGroup,
  fetchGroupMembers,
  joinGroup,
  setActiveGroupId,
} from '../store/slices/groupsSlice';
import {
  clearPostSearch,
  createComment,
  createPost,
  deleteComment,
  deletePost,
  dislikePost,
  fetchPostComments,
  likePost,
  searchPosts,
  setActiveHashtag,
  updateComment,
  updatePost,
} from '../store/slices/postsSlice';
import { addNotification, openCreateGroupModal } from '../store/slices/uiSlice';
import './FeedPage.css';

const DEFAULT_GROUPS_WIDTH = 350;
const MIN_GROUPS_WIDTH = 280;
const MAX_GROUPS_WIDTH = 620;

const readStoredWidth = () => {
  try {
    const raw = window.localStorage?.getItem('sm_groups_panel_width');
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= MIN_GROUPS_WIDTH && parsed <= MAX_GROUPS_WIDTH) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_GROUPS_WIDTH;
};

export default function FeedPage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const composerRef = useRef(null);
  const gridRef = useRef(null);

  const [groupsWidth, setGroupsWidth] = useState(readStoredWidth);
  const [isResizingWidth, setIsResizingWidth] = useState(false);

  const currentUser = useSelector(selectAuthUser);
  const {
    items: posts,
    searchResults,
    searchQuery: postSearchTerm,
    likedPostIds,
    likeCountsByPostId,
    commentsByPostId,
    activeHashtag,
    loading,
    creating,
  } = useSelector((state) => state.posts);
  const acceptedFriends = useSelector((state) => state.friends.accepted);
  const onlineUserIds = useSelector((state) => state.friends.onlineUserIds);
  const globalSearch = useSelector((state) => state.ui.globalSearch);

  const { myGroups, discoverGroups, activeGroupId, membersByGroupId } = useSelector(
    (state) => state.groups
  );
  const {
    messagesByGroupId,
    typingUsersByGroupId,
    socketConnected,
    sending,
  } = useSelector((state) => state.groupMessages);

  useEffect(() => {
    if (location.state?.focusComposer) {
      composerRef.current?.focus();
    }
  }, [location.state?.focusComposer]);

  useEffect(() => {
    const trimmed = globalSearch.trim();
    if (!trimmed) {
      if (postSearchTerm) {
        dispatch(clearPostSearch());
      }
      return undefined;
    }
    const timer = setTimeout(() => {
      dispatch(searchPosts(trimmed));
    }, 350);
    return () => clearTimeout(timer);
  }, [dispatch, globalSearch, postSearchTerm]);

  useEffect(() => {
    if (!activeGroupId) return undefined;
    dispatch(fetchGroupMembers(activeGroupId));
    dispatch(fetchGroupMessages({ groupId: activeGroupId }));
    groupSocketClient.joinGroup(activeGroupId);
    return () => {
      groupSocketClient.leaveGroup(activeGroupId);
    };
  }, [dispatch, activeGroupId]);

  const displayedPosts = useMemo(() => {
    const base =
      globalSearch.trim() && Array.isArray(searchResults) ? searchResults : posts;
    const searchLower = globalSearch.trim().toLowerCase();

    return base.filter((post) => {
      const text = `${post.title || ''} ${post.post_body || ''}`.toLowerCase();
      if (activeHashtag && !text.includes(activeHashtag.toLowerCase())) {
        return false;
      }
      if (searchLower && !Array.isArray(searchResults)) {
        return (
          text.includes(searchLower) ||
          (post.name || '').toLowerCase().includes(searchLower) ||
          (post.username || '').toLowerCase().includes(searchLower)
        );
      }
      return true;
    });
  }, [posts, searchResults, globalSearch, activeHashtag]);

  const handleCreatePost = async ({ title, post_body }) => {
    const res = await dispatch(
      createPost({
        user_id: currentUser?.id,
        title,
        post_body,
      })
    );
    if (createPost.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Post published!', type: 'success' }));
      return true;
    }
    dispatch(
      addNotification({
        text: res.payload || 'Unable to publish post.',
        type: 'error',
      })
    );
    return false;
  };

  const handleUpdatePost = async (postId, { title, post_body }) => {
    const res = await dispatch(updatePost({ post_id: postId, title, post_body }));
    if (updatePost.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Post updated.', type: 'success' }));
      return true;
    }
    dispatch(
      addNotification({ text: res.payload || 'Failed to update post.', type: 'error' })
    );
    return false;
  };

  const handleDeletePost = async (postId) => {
    const res = await dispatch(deletePost(postId));
    if (deletePost.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Post deleted.', type: 'info' }));
    } else {
      dispatch(
        addNotification({ text: res.payload || 'Failed to delete post.', type: 'error' })
      );
    }
  };

  const handleLikePost = async (postId) => {
    const res = await dispatch(likePost(postId));
    if (likePost.rejected.match(res)) {
      dispatch(
        addNotification({ text: res.payload || 'Could not like post.', type: 'error' })
      );
    }
  };

  const handleDislikePost = async (postId) => {
    const res = await dispatch(dislikePost(postId));
    if (dislikePost.rejected.match(res)) {
      dispatch(
        addNotification({ text: res.payload || 'Could not remove like.', type: 'error' })
      );
    }
  };

  const handleAddComment = async (postId, content, parentCommentId = null) => {
    const res = await dispatch(
      createComment({
        post_id: postId,
        content,
        parent_comment_id: parentCommentId,
      })
    );
    if (createComment.fulfilled.match(res)) return true;
    dispatch(
      addNotification({ text: res.payload || 'Failed to add comment.', type: 'error' })
    );
    return false;
  };

  const handleUpdateComment = async (postId, commentId, content) => {
    const res = await dispatch(
      updateComment({ post_id: postId, comment_id: commentId, content })
    );
    if (updateComment.fulfilled.match(res)) return true;
    dispatch(
      addNotification({ text: res.payload || 'Failed to update comment.', type: 'error' })
    );
    return false;
  };

  const handleDeleteComment = async (postId, commentId) => {
    const res = await dispatch(deleteComment({ post_id: postId, comment_id: commentId }));
    if (deleteComment.rejected.match(res)) {
      dispatch(
        addNotification({ text: res.payload || 'Failed to delete comment.', type: 'error' })
      );
    }
  };

  const handleSendGroupMessage = async (payload) => {
    const res = await dispatch(sendGroupMessage(payload));
    if (sendGroupMessage.fulfilled.match(res)) return true;
    dispatch(
      addNotification({ text: res.payload || 'Failed to send message.', type: 'error' })
    );
    return false;
  };

  const handleSendTaggedMessage = async (payload) => {
    const res = await dispatch(sendTaggedGroupMessage(payload));
    if (sendTaggedGroupMessage.fulfilled.match(res)) return true;
    dispatch(
      addNotification({
        text: res.payload || 'Failed to send tagged message.',
        type: 'error',
      })
    );
    return false;
  };

  const handleJoinGroup = async (groupId) => {
    const res = await dispatch(joinGroup(groupId));
    if (joinGroup.fulfilled.match(res)) {
      dispatch(setActiveGroupId(groupId));
      dispatch(addNotification({ text: 'Joined group!', type: 'success' }));
    } else {
      dispatch(
        addNotification({ text: res.payload || 'Unable to join group.', type: 'error' })
      );
    }
  };

  const handleExitGroup = async (groupId) => {
    const res = await dispatch(exitGroup(groupId));
    if (exitGroup.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Left group.', type: 'info' }));
    } else {
      dispatch(
        addNotification({ text: res.payload || 'Unable to exit group.', type: 'error' })
      );
    }
  };

  useEffect(() => {
    if (!isResizingWidth) return undefined;

    const handlePointerMove = (e) => {
      const containerRect = gridRef.current?.getBoundingClientRect();
      if (!containerRect) return;
      const nextWidth = Math.round(containerRect.right - e.clientX);
      const clamped = Math.min(MAX_GROUPS_WIDTH, Math.max(MIN_GROUPS_WIDTH, nextWidth));
      setGroupsWidth(clamped);
    };

    const handlePointerUp = () => {
      setIsResizingWidth(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isResizingWidth]);

  useEffect(() => {
    try {
      window.localStorage?.setItem('sm_groups_panel_width', String(groupsWidth));
    } catch {
      // Ignore storage errors
    }
  }, [groupsWidth]);

  const handleResizerKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setGroupsWidth((prev) => Math.min(MAX_GROUPS_WIDTH, prev + 20));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setGroupsWidth((prev) => Math.max(MIN_GROUPS_WIDTH, prev - 20));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setGroupsWidth(DEFAULT_GROUPS_WIDTH);
    }
  };

  return (
    <div
      ref={gridRef}
      className={`sm-feed-grid ${isResizingWidth ? 'is-resizing' : ''}`}
    >
      <div className="sm-feed-center">
        <NetworkGraph
          currentUser={currentUser}
          friends={acceptedFriends}
          onlineUserIds={onlineUserIds}
          socketConnected={socketConnected}
          onSelectConnection={(node) => {
            if (node?.username) {
              navigate(APP_ROUTES.FRIENDS);
            }
          }}
        />

        <PostComposer
          user={currentUser}
          friends={acceptedFriends}
          inputRef={composerRef}
          onCreatePost={handleCreatePost}
          isSubmitting={creating}
        />

        {(activeHashtag || globalSearch.trim()) && (
          <div className="sm-active-filter-bar">
            <span>
              Filtering by{' '}
              {activeHashtag ? <strong>{activeHashtag}</strong> : null}
              {activeHashtag && globalSearch.trim() ? ' & ' : null}
              {globalSearch.trim() ? <strong>"{globalSearch.trim()}"</strong> : null}
            </span>
            <button
              type="button"
              onClick={() => {
                dispatch(setActiveHashtag(null));
                dispatch(clearPostSearch());
              }}
            >
              Clear filter
            </button>
          </div>
        )}

        <Feed
          posts={displayedPosts}
          currentUser={currentUser}
          likedPostIds={likedPostIds}
          likeCountsByPostId={likeCountsByPostId}
          commentsByPostId={commentsByPostId}
          activeHashtag={activeHashtag}
          loading={loading}
          onSelectHashtag={(tag) => dispatch(setActiveHashtag(tag))}
          onLikePost={handleLikePost}
          onDislikePost={handleDislikePost}
          onUpdatePost={handleUpdatePost}
          onDeletePost={handleDeletePost}
          onAddComment={handleAddComment}
          onLoadComments={(postId) => dispatch(fetchPostComments(postId))}
          onUpdateComment={handleUpdateComment}
          onDeleteComment={handleDeleteComment}
        />
      </div>

      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Resize groups panel width"
        aria-valuemin={MIN_GROUPS_WIDTH}
        aria-valuemax={MAX_GROUPS_WIDTH}
        aria-valuenow={groupsWidth}
        title="Drag to resize Groups panel (double-click to reset)"
        className={`sm-groups-resizer-handle ${isResizingWidth ? 'is-active' : ''}`}
        onPointerDown={(e) => {
          e.preventDefault();
          setIsResizingWidth(true);
        }}
        onDoubleClick={() => setGroupsWidth(DEFAULT_GROUPS_WIDTH)}
        onKeyDown={handleResizerKeyDown}
      >
        <span className="sm-groups-resizer-pill" />
      </div>

      <div className="sm-feed-right" style={{ '--sm-groups-width': `${groupsWidth}px` }}>
        <GroupsPanel
          variant="sidebar"
          currentUser={currentUser}
          groups={myGroups}
          suggestedGroups={discoverGroups.slice(0, 5)}
          activeGroupId={activeGroupId}
          messages={messagesByGroupId[activeGroupId] || []}
          members={membersByGroupId[activeGroupId] || []}
          typingUsers={typingUsersByGroupId[activeGroupId] || {}}
          socketConnected={socketConnected}
          sending={sending}
          onSelectGroup={(id) => dispatch(setActiveGroupId(id))}
          onSendGroupMessage={handleSendGroupMessage}
          onSendTaggedMessage={handleSendTaggedMessage}
          onEditGroupMessage={async (payload) => {
            const res = await dispatch(editGroupMessage(payload));
            return editGroupMessage.fulfilled.match(res);
          }}
          onDeleteGroupMessage={(groupId, messageId) =>
            dispatch(deleteGroupMessage({ groupId, messageId }))
          }
          onJoinGroup={handleJoinGroup}
          onExitGroup={handleExitGroup}
          onOpenCreateGroup={() => dispatch(openCreateGroupModal())}
        />
      </div>
    </div>
  );
}
