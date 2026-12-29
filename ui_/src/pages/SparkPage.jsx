import { useEffect, useRef, useState } from 'react';
import {
  AtSign,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Expand,
  Heart,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Plus,
  Send,
  Share2,
  Trash2,
  Upload,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { resolveMediaUrl } from '../api/AxiosClient';
import ImageLightbox from '../components/Layout/ImageLightbox';
import SparkLogo from '../components/Layout/SparkLogo';
import UserAvatar from '../components/Layout/UserAvatar';
import { selectAuthUser } from '../store/slices/authSlice';
import {
  addSparkComment,
  deleteSpark,
  deleteSparkComment,
  fetchAllSparks,
  fetchSparkComments,
  shareSpark,
  tagFriendsOnSpark,
  toggleBookmarkSpark,
  toggleLikeSpark,
  uploadSpark,
} from '../store/slices/sparkSlice';
import { addNotification } from '../store/slices/uiSlice';
import './SparkPage.css';

export default function SparkPage() {
  const dispatch = useDispatch();
  const user = useSelector(selectAuthUser);
  const acceptedFriends = useSelector((state) => state.friends.accepted);
  const { reels, bookmarkedIds, commentsBySparkId, loading, uploading } =
    useSelector((state) => state.spark);

  // Mobile-only upload visibility strictly synced with viewport <= 768px
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 768px)').matches
      : false
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [pausedIds, setPausedIds] = useState({});
  const [openCommentsForId, setOpenCommentsForId] = useState(null);
  const [openTagForId, setOpenTagForId] = useState(null);
  const [openShareForId, setOpenShareForId] = useState(null);
  const [commentText, setCommentText] = useState('');

  // Mobile-only upload sheet state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadMusic, setUploadMusic] = useState('');
  const [uploadTaggedIds, setUploadTaggedIds] = useState([]);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState('');
  const [uploadMediaType, setUploadMediaType] = useState('video');
  const [uploadError, setUploadError] = useState('');

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState('');
  const [lightboxCaption, setLightboxCaption] = useState('');

  const feedRef = useRef(null);
  const cardRefs = useRef([]);
  const videoRefs = useRef({});
  const fileInputRef = useRef(null);

  useEffect(() => {
    dispatch(fetchAllSparks());
  }, [dispatch]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(max-width: 768px)');
    const handleChange = (e) => {
      setIsMobileView(e.matches);
      if (!e.matches) {
        setUploadOpen(false);
      }
    };
    setIsMobileView(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const container = feedRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(entry.target.getAttribute('data-index'));
            if (Number.isFinite(idx)) {
              setActiveIndex(idx);
            }
          }
        });
      },
      { root: container, threshold: 0.6 }
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [reels.length]);

  useEffect(() => {
    reels.forEach((reel, idx) => {
      const video = videoRefs.current[reel.id];
      if (!video) return;
      if (idx === activeIndex && !pausedIds[reel.id]) {
        video.play?.().catch(() => {});
      } else {
        video.pause?.();
      }
    });
  }, [activeIndex, pausedIds, reels]);

  const scrollToReel = (nextIdx) => {
    const clamped = Math.max(0, Math.min(reels.length - 1, nextIdx));
    const el = cardRefs.current[clamped];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setActiveIndex(clamped);
  };

  const handleTogglePlay = (reelId) => {
    const video = videoRefs.current[reelId];
    if (!video) return;
    setPausedIds((prev) => {
      const nextPaused = !prev[reelId];
      if (nextPaused) video.pause?.();
      else video.play?.().catch(() => {});
      return { ...prev, [reelId]: nextPaused };
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (uploadPreviewUrl) {
      URL.revokeObjectURL(uploadPreviewUrl);
    }
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setUploadError('Select a video (MP4/WebM/MOV) or image file.');
      return;
    }
    setUploadError('');
    setUploadFile(file);
    setUploadMediaType(isVideo ? 'video' : 'image');
    setUploadPreviewUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const toggleUploadTag = (friendId) => {
    setUploadTaggedIds((prev) =>
      prev.includes(friendId)
        ? prev.filter((id) => id !== friendId)
        : [...prev, friendId]
    );
  };

  const resetUploadSheet = () => {
    if (uploadPreviewUrl) URL.revokeObjectURL(uploadPreviewUrl);
    setUploadOpen(false);
    setUploadCaption('');
    setUploadMusic('');
    setUploadTaggedIds([]);
    setUploadFile(null);
    setUploadPreviewUrl('');
    setUploadError('');
  };

  const handlePublishSpark = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadError('Choose a video or image reel first.');
      return;
    }

    const res = await dispatch(
      uploadSpark({
        file: uploadFile,
        caption: uploadCaption.trim(),
        music_label: uploadMusic.trim(),
        taggedUserIds: uploadTaggedIds,
      })
    );

    if (uploadSpark.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Spark reel published!', type: 'success' }));
      resetUploadSheet();
      setTimeout(() => scrollToReel(0), 60);
    } else {
      setUploadError(res.payload || 'Unable to upload Spark reel.');
    }
  };

  const handleOpenComments = (sparkId) => {
    const next = openCommentsForId === sparkId ? null : sparkId;
    setOpenCommentsForId(next);
    setOpenTagForId(null);
    setOpenShareForId(null);
    if (next) {
      dispatch(fetchSparkComments(sparkId));
    }
  };

  const handleCommentSubmit = async (e, sparkId) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    const res = await dispatch(addSparkComment({ sparkId, content: trimmed }));
    if (addSparkComment.fulfilled.match(res)) {
      setCommentText('');
    } else {
      dispatch(
        addNotification({ text: res.payload || 'Failed to add comment.', type: 'error' })
      );
    }
  };

  const handleShareSpark = async (reel, friendId = null) => {
    if (!friendId && navigator?.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(
          `${reel.caption || 'Watch this Spark'} — ${window.location.origin}/spark`
        );
      } catch {
        // Ignore clipboard errors
      }
    }
    const res = await dispatch(
      shareSpark({ sparkId: reel.id, sharedToUserId: friendId })
    );
    if (shareSpark.fulfilled.match(res)) {
      dispatch(
        addNotification({
          text: friendId ? 'Spark shared with friend!' : 'Spark link copied & shared!',
          type: 'success',
        })
      );
      setOpenShareForId(null);
    }
  };

  const handleTagFriendOnExisting = async (sparkId, friendId) => {
    const res = await dispatch(
      tagFriendsOnSpark({ sparkId, taggedUserIds: [friendId] })
    );
    if (tagFriendsOnSpark.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Friend tagged on Spark!', type: 'success' }));
    } else {
      dispatch(
        addNotification({ text: res.payload || 'Could not tag friend.', type: 'error' })
      );
    }
  };

  return (
    <section className="sm-spark-section" aria-label="Spark Reels">
      <div className="sm-spark-header">
        <div className="sm-spark-title">
          <span className="sm-spark-flame">
            <SparkLogo size={20} />
          </span>
          <div>
            <h2>Spark</h2>
            <span>
              {reels.length > 0
                ? `Reel ${activeIndex + 1} of ${reels.length}`
                : 'Short vertical reels'}
            </span>
          </div>
        </div>

        <div className="sm-spark-header-actions">
          {/* Upload Reel ONLY appears on mobile view (<= 768px) */}
          {isMobileView && (
            <button
              type="button"
              className="sm-spark-upload-btn"
              onClick={() => setUploadOpen(true)}
            >
              <Plus size={15} />
              <span>Upload Spark</span>
            </button>
          )}

          {reels.length > 1 && (
            <div className="sm-spark-step-controls">
              <button
                type="button"
                className="sm-spark-nav-btn"
                aria-label="Previous Spark"
                disabled={activeIndex === 0}
                onClick={() => scrollToReel(activeIndex - 1)}
              >
                <ChevronUp size={18} />
              </button>
              <button
                type="button"
                className="sm-spark-nav-btn"
                aria-label="Next Spark"
                disabled={activeIndex >= reels.length - 1}
                onClick={() => scrollToReel(activeIndex + 1)}
              >
                <ChevronDown size={18} />
              </button>
            </div>
          )}
        </div>
      </div>

      {loading && reels.length === 0 ? (
        <div className="sm-card sm-spark-empty-state" role="status">
          <p>Loading Spark reels...</p>
        </div>
      ) : reels.length === 0 ? (
        <div className="sm-card sm-spark-empty-state">
          <span className="sm-spark-empty-emblem">
            <SparkLogo size={42} />
          </span>
          <h3>No Spark Reels Yet</h3>
          <p>
            {isMobileView
              ? 'Tap Upload Spark above to share your first video or photo reel and tag friends.'
              : 'Switch to mobile view to upload a Spark reel, or wait for friends to share one.'}
          </p>
        </div>
      ) : (
        <div ref={feedRef} className="sm-spark-scroll-feed" tabIndex={0}>
          {reels.map((reel, idx) => {
            const isSaved = bookmarkedIds.includes(reel.id);
            const reelComments = commentsBySparkId[reel.id] || [];
            const isPaused = Boolean(pausedIds[reel.id]);
            const isOwner = user?.id && reel.user_id === user.id;
            const safeMedia = resolveMediaUrl(reel.mediaUrl);

            return (
              <article
                key={reel.id}
                data-index={idx}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className="sm-spark-reel-card"
              >
                <div className="sm-spark-stage">
                  {reel.mediaType === 'video' && safeMedia ? (
                    <>
                      <video
                        ref={(el) => {
                          videoRefs.current[reel.id] = el;
                        }}
                        src={safeMedia}
                        loop
                        muted={muted}
                        playsInline
                        className="sm-spark-video"
                        onClick={() => handleTogglePlay(reel.id)}
                      />
                      <div className="sm-spark-media-controls">
                        <button
                          type="button"
                          aria-label={isPaused ? 'Play reel' : 'Pause reel'}
                          onClick={() => handleTogglePlay(reel.id)}
                        >
                          {isPaused ? <Play size={15} /> : <Pause size={15} />}
                        </button>
                        <button
                          type="button"
                          aria-label={muted ? 'Unmute reel' : 'Mute reel'}
                          onClick={() => setMuted((prev) => !prev)}
                        >
                          {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            aria-label="Delete Spark"
                            onClick={() => dispatch(deleteSpark(reel.id))}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </>
                  ) : safeMedia ? (
                    <>
                      <img
                        src={safeMedia}
                        alt={reel.caption || 'Spark reel'}
                        className="sm-spark-image"
                        onClick={() => {
                          setLightboxSrc(safeMedia);
                          setLightboxCaption(reel.caption || reel.authorName);
                          setLightboxOpen(true);
                        }}
                      />
                      <div className="sm-spark-media-controls">
                        <button
                          type="button"
                          aria-label="View image full screen"
                          onClick={() => {
                            setLightboxSrc(safeMedia);
                            setLightboxCaption(reel.caption || reel.authorName);
                            setLightboxOpen(true);
                          }}
                        >
                          <Expand size={15} />
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            aria-label="Delete Spark"
                            onClick={() => dispatch(deleteSpark(reel.id))}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </>
                  ) : null}

                  <div className="sm-spark-overlay-bottom">
                    <div className="sm-spark-creator-row">
                      <UserAvatar
                        name={reel.authorName}
                        avatarUrl={reel.authorAvatarUrl}
                        size={36}
                        ring
                      />
                      <div>
                        <strong>{reel.authorName}</strong>
                        <span>@{reel.authorUsername}</span>
                      </div>
                    </div>

                    {reel.caption && <p className="sm-spark-caption">{reel.caption}</p>}

                    {reel.taggedUsers?.length > 0 && (
                      <div className="sm-spark-tagged-chips">
                        {reel.taggedUsers.map((tagged) => (
                          <span key={tagged.id} className="sm-spark-tag-chip">
                            @{tagged.username}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="sm-spark-audio-line">
                      <Music2 size={13} />
                      <span>{reel.musicLabel}</span>
                    </div>
                  </div>

                  <div className="sm-spark-side-actions">
                    <button
                      type="button"
                      className={`sm-spark-action-btn ${reel.likedByMe ? 'is-liked' : ''}`}
                      aria-label="Like Spark"
                      onClick={() => dispatch(toggleLikeSpark(reel.id))}
                    >
                      <Heart size={21} />
                      <span>{reel.likesCount}</span>
                    </button>

                    <button
                      type="button"
                      className="sm-spark-action-btn"
                      aria-label="Comments"
                      onClick={() => handleOpenComments(reel.id)}
                    >
                      <MessageCircle size={21} />
                      <span>{reel.commentsCount}</span>
                    </button>

                    <button
                      type="button"
                      className="sm-spark-action-btn"
                      aria-label="Tag friends"
                      onClick={() => {
                        setOpenTagForId((prev) => (prev === reel.id ? null : reel.id));
                        setOpenCommentsForId(null);
                        setOpenShareForId(null);
                      }}
                    >
                      <UserPlus size={20} />
                      <span>{reel.taggedUsers?.length || 0}</span>
                    </button>

                    <button
                      type="button"
                      className="sm-spark-action-btn"
                      aria-label="Share Spark"
                      onClick={() => {
                        setOpenShareForId((prev) => (prev === reel.id ? null : reel.id));
                        setOpenCommentsForId(null);
                        setOpenTagForId(null);
                      }}
                    >
                      <Share2 size={20} />
                      <span>{reel.sharesCount}</span>
                    </button>

                    <button
                      type="button"
                      className={`sm-spark-action-btn ${isSaved ? 'is-saved' : ''}`}
                      aria-label="Save Spark"
                      onClick={() => dispatch(toggleBookmarkSpark(reel.id))}
                    >
                      <Bookmark size={20} />
                    </button>
                  </div>

                  {openTagForId === reel.id && (
                    <div className="sm-spark-comments-drawer">
                      <div className="sm-spark-comments-head">
                        <strong>Tag Friends in Spark</strong>
                        <button
                          type="button"
                          aria-label="Close tag drawer"
                          onClick={() => setOpenTagForId(null)}
                        >
                          <X size={15} />
                        </button>
                      </div>
                      <div className="sm-spark-friend-picker">
                        {acceptedFriends.length === 0 ? (
                          <p className="sm-spark-comment-empty">
                            Connect with friends first to tag them here.
                          </p>
                        ) : (
                          acceptedFriends.map((friend) => {
                            const alreadyTagged = reel.taggedUsers?.some(
                              (u) => u.id === friend.friend_user_id
                            );
                            return (
                              <button
                                key={friend.friend_user_id}
                                type="button"
                                disabled={alreadyTagged}
                                className={`sm-spark-friend-pill ${
                                  alreadyTagged ? 'is-tagged' : ''
                                }`}
                                onClick={() =>
                                  handleTagFriendOnExisting(reel.id, friend.friend_user_id)
                                }
                              >
                                <AtSign size={12} />
                                <span>{friend.name || friend.username}</span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {openShareForId === reel.id && (
                    <div className="sm-spark-comments-drawer">
                      <div className="sm-spark-comments-head">
                        <strong>Share Spark</strong>
                        <button
                          type="button"
                          aria-label="Close share drawer"
                          onClick={() => setOpenShareForId(null)}
                        >
                          <X size={15} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="sm-btn-primary"
                        onClick={() => handleShareSpark(reel, null)}
                      >
                        Copy Spark Link
                      </button>
                      {acceptedFriends.length > 0 && (
                        <div className="sm-spark-friend-picker">
                          {acceptedFriends.map((friend) => (
                            <button
                              key={friend.friend_user_id}
                              type="button"
                              className="sm-spark-friend-pill"
                              onClick={() =>
                                handleShareSpark(reel, friend.friend_user_id)
                              }
                            >
                              <Send size={12} />
                              <span>{friend.name || friend.username}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {openCommentsForId === reel.id && (
                    <div className="sm-spark-comments-drawer">
                      <div className="sm-spark-comments-head">
                        <strong>Comments ({reelComments.length})</strong>
                        <button
                          type="button"
                          aria-label="Close comments"
                          onClick={() => setOpenCommentsForId(null)}
                        >
                          <X size={15} />
                        </button>
                      </div>
                      <ul className="sm-spark-comments-list">
                        {reelComments.length === 0 ? (
                          <li className="sm-spark-comment-empty">
                            Be the first to comment on this Spark.
                          </li>
                        ) : (
                          reelComments.map((c) => {
                            const canDel =
                              user?.id &&
                              (c.user_id === user.id || reel.user_id === user.id);
                            return (
                              <li key={c.id} className="sm-spark-comment-row">
                                <div className="sm-spark-comment-author">
                                  <UserAvatar
                                    name={c.authorName || c.authorUsername}
                                    avatarUrl={c.authorAvatarUrl}
                                    size={22}
                                  />
                                  <span>
                                    <strong>@{c.authorUsername}</strong> {c.content}
                                  </span>
                                </div>
                                {canDel && (
                                  <button
                                    type="button"
                                    aria-label="Delete comment"
                                    onClick={() =>
                                      dispatch(
                                        deleteSparkComment({
                                          sparkId: reel.id,
                                          commentId: c.id,
                                        })
                                      )
                                    }
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </li>
                            );
                          })
                        )}
                      </ul>
                      <form
                        className="sm-spark-comment-form"
                        onSubmit={(e) => handleCommentSubmit(e, reel.id)}
                      >
                        <input
                          type="text"
                          placeholder="Add a comment..."
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                        />
                        <button type="submit" aria-label="Post comment">
                          <Send size={14} />
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Mobile-Only Upload Spark Modal */}
      {isMobileView && uploadOpen && (
        <div
          className="sm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Upload Spark Reel"
          onClick={resetUploadSheet}
        >
          <div className="sm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sm-modal-head sm-spark-modal-head">
              <div className="sm-spark-modal-brand">
                <span className="sm-modal-icon sm-spark-modal-icon">
                  <SparkLogo size={24} />
                </span>
                <div>
                  <h2>Upload Spark</h2>
                  <p>Post a vertical video or photo reel and tag friends.</p>
                </div>
              </div>
              <button
                type="button"
                className="sm-modal-close sm-spark-modal-close"
                aria-label="Close upload"
                onClick={resetUploadSheet}
              >
                <X size={18} />
              </button>
            </div>

            <form className="sm-modal-form" onSubmit={handlePublishSpark}>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp,image/gif"
                className="sm-hidden-file-input"
                onChange={handleFileChange}
              />

              {uploadPreviewUrl ? (
                <div className="sm-spark-upload-preview">
                  {uploadMediaType === 'video' ? (
                    <video src={uploadPreviewUrl} controls className="sm-spark-preview-media" />
                  ) : (
                    <>
                      <img
                        src={uploadPreviewUrl}
                        alt="Spark preview"
                        className="sm-spark-preview-media"
                        onClick={() => {
                          setLightboxSrc(uploadPreviewUrl);
                          setLightboxCaption(uploadFile?.name || 'Spark preview');
                          setLightboxOpen(true);
                        }}
                      />
                      <button
                        type="button"
                        className="sm-spark-preview-expand"
                        onClick={() => {
                          setLightboxSrc(uploadPreviewUrl);
                          setLightboxCaption(uploadFile?.name || 'Spark preview');
                          setLightboxOpen(true);
                        }}
                      >
                        <Expand size={13} />
                        <span>Full Screen</span>
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="sm-spark-dropzone"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={22} />
                  <strong>Select Video or Image</strong>
                  <span>Tap to pick from your mobile device</span>
                </button>
              )}

              <div className="sm-modal-field">
                <label htmlFor="spark-caption-input">Caption &amp; Hashtags</label>
                <textarea
                  id="spark-caption-input"
                  rows={2}
                  maxLength={220}
                  placeholder="Write a caption... #spark"
                  value={uploadCaption}
                  onChange={(e) => setUploadCaption(e.target.value)}
                />
              </div>

              <div className="sm-modal-field">
                <label htmlFor="spark-music-input">Sound / Audio Label (Optional)</label>
                <input
                  id="spark-music-input"
                  type="text"
                  maxLength={120}
                  placeholder="Original Spark"
                  value={uploadMusic}
                  onChange={(e) => setUploadMusic(e.target.value)}
                />
              </div>

              {acceptedFriends.length > 0 && (
                <div className="sm-modal-field">
                  <label>Tag Friends</label>
                  <div className="sm-spark-friend-picker">
                    {acceptedFriends.map((friend) => {
                      const active = uploadTaggedIds.includes(friend.friend_user_id);
                      return (
                        <button
                          key={friend.friend_user_id}
                          type="button"
                          className={`sm-spark-friend-pill ${active ? 'is-tagged' : ''}`}
                          onClick={() => toggleUploadTag(friend.friend_user_id)}
                        >
                          <AtSign size={12} />
                          <span>{friend.name || friend.username}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {uploadError && (
                <p className="sm-modal-error" role="alert">
                  {uploadError}
                </p>
              )}

              <div className="sm-modal-actions">
                <button type="button" className="sm-btn-ghost" onClick={resetUploadSheet}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="sm-btn-primary"
                  disabled={uploading}
                >
                  {uploading ? 'Uploading...' : 'Publish Spark'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImageLightbox
        isOpen={lightboxOpen}
        src={lightboxSrc}
        caption={lightboxCaption}
        onClose={() => setLightboxOpen(false)}
      />
    </section>
  );
}
