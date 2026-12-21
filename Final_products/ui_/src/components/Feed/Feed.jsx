import { useState } from 'react';
import {
  Bookmark,
  CornerDownRight,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Send,
  Share2,
  ThumbsDown,
  Trash2,
} from 'lucide-react';
import { resolveMediaUrl } from '../../api/AxiosClient';
import './Feed.css';

function formatRelativeTime(dateInput) {
  if (!dateInput) return 'Just now';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString();
}

function AuthorAvatar({ name, avatarUrl }) {
  const safeAvatar = resolveMediaUrl(avatarUrl);
  const palette = {
    Kunal: { shirt: '#3B82F6', female: false },
    Ankita: { shirt: '#10B981', female: true },
    Tamali: { shirt: '#7C3AED', female: true },
    Guru: { shirt: '#2563EB', female: false },
  };
  const style = palette[name] || { shirt: '#3B82F6', female: false };

  return (
    <div className="sm-feed-avatar-wrap">
      <div className="sm-feed-avatar">
        {safeAvatar ? (
          <img
            src={safeAvatar}
            alt={name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
            {style.female && (
              <path
                d="M24 46 C24 18, 76 18, 76 46 L80 82 C68 86, 32 86, 20 82 Z"
                fill="#1E2430"
              />
            )}
            <path d="M16 100 C16 75, 84 75, 84 100 Z" fill={style.shirt} />
            <rect x="41" y="60" width="18" height="20" rx="6" fill="#F1C27D" />
            <circle cx="50" cy="44" r="21" fill="#F1C27D" />
            <path
              d={
                style.female
                  ? 'M29 42 C30 22, 70 22, 71 42 C64 30, 46 28, 29 42 Z'
                  : 'M28 40 C28 19, 72 19, 72 40 C66 28, 34 28, 28 40 Z'
              }
              fill="#111827"
            />
            <circle cx="42.5" cy="43" r="2.3" fill="#111827" />
            <circle cx="57.5" cy="43" r="2.3" fill="#111827" />
            <path
              d="M43.5 53 Q50 58 56.5 53"
              stroke="#111827"
              strokeWidth="2.2"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
      <span className="sm-feed-status-dot" />
    </div>
  );
}

function RichPostText({ text, onHashtagClick }) {
  const parts = String(text || '').split(/(#[a-zA-Z0-9_]+)/g);
  return (
    <p className="sm-feed-body">
      {parts.map((part, idx) =>
        part.startsWith('#') ? (
          <button
            key={`${part}-${idx}`}
            type="button"
            className="sm-inline-hashtag"
            onClick={() => onHashtagClick?.(part)}
          >
            {part}
          </button>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </p>
  );
}

export default function Feed({
  posts = [],
  currentUser,
  likedPostIds = [],
  likeCountsByPostId = {},
  commentsByPostId = {},
  activeHashtag,
  loading = false,
  onSelectHashtag,
  onLikePost,
  onDislikePost,
  onUpdatePost,
  onDeletePost,
  onAddComment,
  onLoadComments,
  onUpdateComment,
  onDeleteComment,
}) {
  const [openCommentsFor, setOpenCommentsFor] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [editingPostId, setEditingPostId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingPostText, setEditingPostText] = useState('');
  const [openMenuId, setOpenMenuId] = useState(null);
  const [editingComment, setEditingComment] = useState(null);
  const [bookmarked, setBookmarked] = useState({});
  const [sharedId, setSharedId] = useState(null);

  const toggleComments = (postId) => {
    setOpenCommentsFor((prev) => {
      const nextOpen = !prev[postId];
      if (nextOpen) {
        onLoadComments?.(postId);
      }
      return { ...prev, [postId]: nextOpen };
    });
  };

  const handleCommentSubmit = async (e, postId) => {
    e.preventDefault();
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;

    const ok = await onAddComment?.(postId, text, null);
    if (ok) {
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    }
  };

  const handleReplySubmit = async (e, postId, parentCommentId) => {
    e.preventDefault();
    const text = replyText.trim();
    if (!text) return;
    const ok = await onAddComment?.(postId, text, parentCommentId);
    if (ok) {
      setReplyTarget(null);
      setReplyText('');
    }
  };

  const handleSavePostEdit = async (postId) => {
    const trimmedTitle = editingTitle.trim();
    const trimmedBody = editingPostText.trim();
    if (!trimmedTitle && !trimmedBody) return;
    const ok = await onUpdatePost?.(postId, {
      title: trimmedTitle || trimmedBody.slice(0, 90),
      post_body: trimmedBody,
    });
    if (ok) {
      setEditingPostId(null);
      setEditingTitle('');
      setEditingPostText('');
    }
  };

  const handleSaveCommentEdit = async (postId, commentId) => {
    if (!editingComment?.text?.trim()) return;
    const ok = await onUpdateComment?.(postId, commentId, editingComment.text.trim());
    if (ok) {
      setEditingComment(null);
    }
  };

  const handleShare = async (post) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${post.title}\n${post.post_body || ''}`);
      }
    } catch {
      // Ignore clipboard permission errors
    }
    setSharedId(post.id);
    setTimeout(() => setSharedId((prev) => (prev === post.id ? null : prev)), 1800);
  };

  if (loading && posts.length === 0) {
    return (
      <section className="sm-card sm-feed-empty" role="status">
        <p>Loading posts from your Soulmate network...</p>
      </section>
    );
  }

  if (posts.length === 0) {
    return (
      <section className="sm-card sm-feed-empty">
        <p>
          {activeHashtag
            ? `No text posts found matching ${activeHashtag}.`
            : 'No posts yet. Share the first update above!'}
        </p>
        {activeHashtag && (
          <button
            type="button"
            className="sm-clear-filter-btn"
            onClick={() => onSelectHashtag?.(null)}
          >
            Show all posts
          </button>
        )}
      </section>
    );
  }

  return (
    <div className="sm-feed-list">
      {posts.map((post) => {
        const isCommentsOpen = Boolean(openCommentsFor[post.id]);
        const isMenuOpen = openMenuId === post.id;
        const isEditing = editingPostId === post.id;
        const isOwner = Boolean(currentUser?.id && post.user_id === currentUser.id);
        const isLiked = likedPostIds.includes(post.id);
        const likesCount = likeCountsByPostId[post.id] ?? (isLiked ? 1 : 0);
        const postComments = commentsByPostId[post.id] || [];
        const topLevelComments = postComments.filter((c) => !c.parent_comment_id);

        return (
          <article key={post.id} className="sm-card sm-feed-card">
            <div className="sm-feed-card-head">
              <div className="sm-feed-author">
                <AuthorAvatar name={post.name} avatarUrl={post.avatar_url} />
                <div>
                  <div className="sm-author-line">
                    <strong>{post.name}</strong>
                  </div>
                  <div className="sm-author-sub">
                    <span>@{post.username}</span>
                    <span>•</span>
                    <span>{formatRelativeTime(post.created_at)}</span>
                  </div>
                </div>
              </div>

              {isOwner && (
                <div className="sm-post-menu-wrap">
                  <button
                    type="button"
                    className="sm-post-more-btn"
                    aria-label="Post options"
                    onClick={() =>
                      setOpenMenuId((prev) => (prev === post.id ? null : post.id))
                    }
                  >
                    <MoreHorizontal size={18} />
                  </button>
                  {isMenuOpen && (
                    <div className="sm-post-menu">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPostId(post.id);
                          setEditingTitle(post.title || '');
                          setEditingPostText(post.post_body || '');
                          setOpenMenuId(null);
                        }}
                      >
                        <Pencil size={14} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="is-danger"
                        onClick={() => {
                          setOpenMenuId(null);
                          onDeletePost?.(post.id);
                        }}
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {isEditing ? (
              <div className="sm-edit-post-box">
                <input
                  type="text"
                  className="sm-edit-post-title"
                  maxLength={100}
                  placeholder="Post title..."
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                />
                <textarea
                  rows={3}
                  placeholder="Post content..."
                  value={editingPostText}
                  onChange={(e) => setEditingPostText(e.target.value)}
                />
                <div className="sm-edit-post-actions">
                  <button
                    type="button"
                    className="sm-btn-ghost"
                    onClick={() => setEditingPostId(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="sm-btn-primary"
                    onClick={() => handleSavePostEdit(post.id)}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <>
                {post.title && <h4 className="sm-feed-title">{post.title}</h4>}
                {post.post_body && (
                  <RichPostText
                    text={post.post_body}
                    onHashtagClick={onSelectHashtag}
                  />
                )}
              </>
            )}

            <div className="sm-feed-footer">
              <div className="sm-feed-stats-actions">
                <button
                  type="button"
                  className={`sm-feed-action-btn ${isLiked ? 'is-liked' : ''}`}
                  onClick={() =>
                    isLiked ? onDislikePost?.(post.id) : onLikePost?.(post.id)
                  }
                >
                  <Heart size={16} />
                  <span>
                    {isLiked ? 'Liked' : 'Like'}
                    {likesCount > 0 ? ` (${likesCount})` : ''}
                  </span>
                </button>

                {isLiked && (
                  <button
                    type="button"
                    className="sm-feed-action-btn"
                    onClick={() => onDislikePost?.(post.id)}
                    aria-label="Unlike post"
                    title="Remove like"
                  >
                    <ThumbsDown size={15} />
                  </button>
                )}

                <button
                  type="button"
                  className="sm-feed-action-btn"
                  onClick={() => toggleComments(post.id)}
                >
                  <MessageCircle size={16} />
                  <span>{postComments.length} Comments</span>
                </button>
              </div>

              <div className="sm-feed-right-actions">
                <button
                  type="button"
                  className="sm-feed-icon-action"
                  aria-label="Share post"
                  onClick={() => handleShare(post)}
                >
                  <Share2 size={15} />
                </button>
                <button
                  type="button"
                  className={`sm-feed-icon-action ${bookmarked[post.id] ? 'is-saved' : ''}`}
                  aria-label="Bookmark post"
                  onClick={() =>
                    setBookmarked((prev) => ({
                      ...prev,
                      [post.id]: !prev[post.id],
                    }))
                  }
                >
                  <Bookmark size={15} />
                </button>
              </div>
            </div>

            {sharedId === post.id && (
              <p className="sm-share-toast">Post copied to clipboard.</p>
            )}

            {isCommentsOpen && (
              <div className="sm-comments-section">
                <form
                  className="sm-comment-form"
                  onSubmit={(e) => handleCommentSubmit(e, post.id)}
                >
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    aria-label="Write a comment"
                    value={commentInputs[post.id] || ''}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({
                        ...prev,
                        [post.id]: e.target.value,
                      }))
                    }
                  />
                  <button type="submit" aria-label="Send comment">
                    <Send size={14} />
                  </button>
                </form>

                {postComments.length > 0 && (
                  <ul className="sm-comments-list">
                    {topLevelComments.map((comment) => {
                      const isEditingThis = editingComment?.commentId === comment.id;
                      const isCommentOwner =
                        currentUser?.id && comment.user_id === currentUser.id;
                      const replies = postComments.filter(
                        (r) => r.parent_comment_id === comment.id
                      );

                      return (
                        <li key={comment.id} className="sm-comment-thread">
                          <div className="sm-comment-item">
                            {isEditingThis ? (
                              <div className="sm-comment-edit-row">
                                <input
                                  type="text"
                                  value={editingComment.text}
                                  onChange={(e) =>
                                    setEditingComment((prev) => ({
                                      ...prev,
                                      text: e.target.value,
                                    }))
                                  }
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSaveCommentEdit(post.id, comment.id)
                                  }
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingComment(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="sm-comment-body">
                                  <strong>@{comment.authorUsername}</strong>
                                  <span>{comment.content}</span>
                                </div>
                                <div className="sm-comment-actions">
                                  <button
                                    type="button"
                                    aria-label="Reply to comment"
                                    title="Reply"
                                    onClick={() => {
                                      setReplyTarget(
                                        replyTarget === comment.id ? null : comment.id
                                      );
                                      setReplyText('');
                                    }}
                                  >
                                    <CornerDownRight size={12} />
                                  </button>
                                  {isCommentOwner && (
                                    <>
                                      <button
                                        type="button"
                                        aria-label="Edit comment"
                                        onClick={() =>
                                          setEditingComment({
                                            commentId: comment.id,
                                            text: comment.content,
                                          })
                                        }
                                      >
                                        <Pencil size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label="Delete comment"
                                        onClick={() =>
                                          onDeleteComment?.(post.id, comment.id)
                                        }
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </>
                            )}
                          </div>

                          {replyTarget === comment.id && (
                            <form
                              className="sm-comment-reply-form"
                              onSubmit={(e) =>
                                handleReplySubmit(e, post.id, comment.id)
                              }
                            >
                              <input
                                type="text"
                                placeholder={`Reply to @${comment.authorUsername}...`}
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                              />
                              <button type="submit">Reply</button>
                            </form>
                          )}

                          {replies.length > 0 && (
                            <ul className="sm-comment-replies">
                              {replies.map((reply) => (
                                <li key={reply.id} className="sm-comment-item is-reply">
                                  <div className="sm-comment-body">
                                    <strong>@{reply.authorUsername}</strong>
                                    <span>{reply.content}</span>
                                  </div>
                                  {currentUser?.id && reply.user_id === currentUser.id && (
                                    <div className="sm-comment-actions">
                                      <button
                                        type="button"
                                        aria-label="Delete reply"
                                        onClick={() =>
                                          onDeleteComment?.(post.id, reply.id)
                                        }
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
