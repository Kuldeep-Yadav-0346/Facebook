import { useEffect, useState } from 'react';
import { Lock, Mail, Pencil, X } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { resolveMediaUrl } from '../api/AxiosClient';
import Feed from '../components/Feed/Feed';
import ImageLightbox from '../components/Layout/ImageLightbox';
import ProfileIdentityEditor from '../components/Layout/ProfileIdentityEditor';
import UserAvatar from '../components/Layout/UserAvatar';
import { selectAuthUser } from '../store/slices/authSlice';
import {
  createComment,
  deleteComment,
  deletePost,
  dislikePost,
  fetchLikedPosts,
  fetchPostComments,
  fetchUserPosts,
  likePost,
  updateComment,
  updatePost,
} from '../store/slices/postsSlice';
import { addNotification } from '../store/slices/uiSlice';
import './ProfilePage.css';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const user = useSelector(selectAuthUser);
  const socketConnected = useSelector((state) => state.groupMessages.socketConnected);
  const {
    items: allPosts,
    userPosts,
    likedPosts,
    likedPostIds,
    likeCountsByPostId,
    commentsByPostId,
    loading,
  } = useSelector((state) => state.posts);

  const [tab, setTab] = useState('posts');
  const [editingProfile, setEditingProfile] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    dispatch(fetchUserPosts(user.id));
    dispatch(fetchLikedPosts(user.id));
  }, [dispatch, user?.id]);

  const myPosts =
    userPosts.length > 0
      ? userPosts
      : allPosts.filter((p) => p.user_id === user?.id);

  const shownPosts = tab === 'liked' ? likedPosts : myPosts;
  const resolvedAvatar = resolveMediaUrl(user?.avatar_url);

  return (
    <div className="sm-profile-page">
      <section className="sm-card sm-profile-hero">
        <div className="sm-profile-hero-top">
          <button
            type="button"
            className="sm-profile-avatar-btn"
            aria-label={resolvedAvatar ? 'View profile avatar full screen' : 'Profile avatar'}
            onClick={() => {
              if (resolvedAvatar) {
                setAvatarLightboxOpen(true);
              } else {
                setEditingProfile(true);
              }
            }}
          >
            <UserAvatar
              name={user?.name || 'Member'}
              avatarUrl={user?.avatar_url}
              size={68}
              isOnline={socketConnected}
              ring
            />
          </button>

          <div className="sm-profile-hero-identity">
            <h2>{user?.name || 'Member'}</h2>
            <p className="sm-profile-handle">@{user?.username}</p>
          </div>

          <div className="sm-profile-hero-actions">
            {user?.is_private && (
              <span className="sm-private-pill">
                <Lock size={12} /> Private Profile
              </span>
            )}
            <button
              type="button"
              className="sm-btn-ghost sm-profile-edit-btn"
              onClick={() => setEditingProfile((prev) => !prev)}
            >
              {editingProfile ? <X size={14} /> : <Pencil size={14} />}
              <span>{editingProfile ? 'Close Editor' : 'Edit Profile'}</span>
            </button>
          </div>
        </div>

        {user?.bio && <p className="sm-profile-bio">{user.bio}</p>}

        <div className="sm-profile-meta-row">
          <span>
            <Mail size={14} /> {user?.email}
          </span>
        </div>

        {editingProfile && (
          <div className="sm-profile-editor-drawer">
            <ProfileIdentityEditor
              user={user}
              onSaved={() => setEditingProfile(false)}
              onCancel={() => setEditingProfile(false)}
            />
          </div>
        )}
      </section>

      <ImageLightbox
        isOpen={avatarLightboxOpen}
        src={resolvedAvatar}
        caption={user?.name || 'Profile avatar'}
        onClose={() => setAvatarLightboxOpen(false)}
      />

      <div className="sm-profile-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'posts'}
          className={`sm-friends-tab ${tab === 'posts' ? 'is-active' : ''}`}
          onClick={() => setTab('posts')}
        >
          My Posts ({myPosts.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'liked'}
          className={`sm-friends-tab ${tab === 'liked' ? 'is-active' : ''}`}
          onClick={() => setTab('liked')}
        >
          Liked Posts ({likedPosts.length})
        </button>
      </div>

      <Feed
        posts={shownPosts}
        currentUser={user}
        likedPostIds={likedPostIds}
        likeCountsByPostId={likeCountsByPostId}
        commentsByPostId={commentsByPostId}
        loading={loading}
        onLikePost={(postId) => dispatch(likePost(postId))}
        onDislikePost={(postId) => dispatch(dislikePost(postId))}
        onUpdatePost={async (postId, data) => {
          const res = await dispatch(updatePost({ post_id: postId, ...data }));
          if (updatePost.fulfilled.match(res)) {
            dispatch(addNotification({ text: 'Post updated.', type: 'success' }));
            return true;
          }
          return false;
        }}
        onDeletePost={(postId) => dispatch(deletePost(postId))}
        onAddComment={async (postId, content, parentCommentId = null) => {
          const res = await dispatch(
            createComment({
              post_id: postId,
              content,
              parent_comment_id: parentCommentId,
            })
          );
          return createComment.fulfilled.match(res);
        }}
        onLoadComments={(postId) => dispatch(fetchPostComments(postId))}
        onUpdateComment={async (postId, commentId, content) => {
          const res = await dispatch(
            updateComment({ post_id: postId, comment_id: commentId, content })
          );
          return updateComment.fulfilled.match(res);
        }}
        onDeleteComment={(postId, commentId) =>
          dispatch(deleteComment({ post_id: postId, comment_id: commentId }))
        }
      />
    </div>
  );
}
