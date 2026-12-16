import { useState } from 'react';
import {
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Send,
  Share2,
  ThumbsDown,
  Trash2,
} from 'lucide-react';
import './Feed.css';

function AuthorAvatar({ name }) {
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
  activeHashtag,
  onSelectHashtag,
  onLikePost,
  onDislikePost,
  onUpdatePost,
  onDeletePost,
  onAddComment,
  onUpdateComment,
  onDeleteComment,
}) {
  const [openCommentsFor, setOpenCommentsFor] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [editingPostId, setEditingPostId] = useState(null);
  const [editingPostText, setEditingPostText] = useState('');
  const [openMenuId, setOpenMenuId] = useState(null);
  const [editingComment, setEditingComment] = useState(null);
  const [bookmarked, setBookmarked] = useState({});
  const [sharedId, setSharedId] = useState(null);

  const toggleComments = (postId) => {
    setOpenCommentsFor((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handleCommentSubmit = async (e, postId) => {
    e.preventDefault();
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;

    const ok = await onAddComment(postId, text);
    if (ok) {
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    }
  };

  const handleSavePostEdit = async (postId) => {
    const trimmed = editingPostText.trim();
    if (!trimmed) return;
    const ok = await onUpdatePost(postId, trimmed);
    if (ok) {
      setEditingPostId(null);
      setEditingPostText('');
    }
  };

  const handleSaveCommentEdit = async (postId, commentId) => {
    if (!editingComment?.text?.trim()) return;
    const ok = await onUpdateComment(postId, commentId, editingComment.text.trim());
    if (ok) {
      setEditingComment(null);
    }
  };

  const handleShare = (postId) => {
    setSharedId(postId);
    setTimeout(() => setSharedId((prev) => (prev === postId ? null : prev)), 1800);
  };

  if (posts.length === 0) {
    return (
      <section className="sm-card sm-feed-empty">
        <p>
          {activeHashtag
            ? `No text posts found matching ${activeHashtag}.`
            : 'No text posts match your search yet.'}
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
        const isOwner =
          !post.authorUsername ||
          post.authorUsername === (currentUser?.username || 'guru_dev');

        return (
          <article key={post.id} className="sm-card sm-feed-card">
            <div className="sm-feed-card-head">
              <div className="sm-feed-author">
                <AuthorAvatar name={post.authorName} />
                <div>
                  <div className="sm-author-line">
                    <strong>{post.authorName}</strong>
                    {post.feeling && (
                      <span className="sm-feeling-tag">is feeling {post.feeling}</span>
                    )}
                  </div>
                  <div className="sm-author-sub">
                    <span>@{post.authorUsername}</span>
                    <span>•</span>
                    <span>{post.createdAt}</span>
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
                          setEditingPostText(post.content);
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
                          onDeletePost(post.id);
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
                <textarea
                  rows={2}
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
                <RichPostText
                  text={post.content}
                  onHashtagClick={onSelectHashtag}
                />
                {post.taggedUsers?.length > 0 && (
                  <p className="sm-tagged-line">
                    with{' '}
                    {post.taggedUsers.map((u) => `@${u}`).join(', ')}
                  </p>
                )}
              </>
            )}

            <div className="sm-feed-footer">
              <div className="sm-feed-stats-actions">
                <button
                  type="button"
                  className={`sm-feed-action-btn ${post.likedByMe ? 'is-liked' : ''}`}
                  onClick={() => onLikePost(post.id)}
                >
                  <Heart size={16} />
                  <span>{post.likesCount} Likes</span>
                </button>

                <button
                  type="button"
                  className="sm-feed-action-btn"
                  onClick={() => onDislikePost(post.id)}
                  aria-label="Dislike post"
                >
                  <ThumbsDown size={15} />
                </button>

                <button
                  type="button"
                  className="sm-feed-action-btn"
                  onClick={() => toggleComments(post.id)}
                >
                  <MessageCircle size={16} />
                  <span>{post.comments.length} Comments</span>
                </button>
              </div>

              <div className="sm-feed-right-actions">
                <span className="sm-reaction-summary" aria-hidden="true">
                  ❤️ 😍 🔥 {Math.max(1, Math.floor(post.likesCount / 100))}
                </span>
                <button
                  type="button"
                  className="sm-feed-icon-action"
                  aria-label="Share post"
                  onClick={() => handleShare(post.id)}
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
              <p className="sm-share-toast">Post link ready to share.</p>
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

                <ul className="sm-comments-list">
                  {post.comments.map((comment) => {
                    const isEditingThis =
                      editingComment?.commentId === comment.id;
                    return (
                      <li key={comment.id} className="sm-comment-item">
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
                              <strong>@{comment.author}</strong>
                              <span>{comment.text}</span>
                            </div>
                            <div className="sm-comment-actions">
                              <button
                                type="button"
                                aria-label="Edit comment"
                                onClick={() =>
                                  setEditingComment({
                                    commentId: comment.id,
                                    text: comment.text,
                                  })
                                }
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                type="button"
                                aria-label="Delete comment"
                                onClick={() =>
                                  onDeleteComment(post.id, comment.id)
                                }
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
