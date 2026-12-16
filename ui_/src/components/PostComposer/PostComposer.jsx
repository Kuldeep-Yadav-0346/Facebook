import { useState } from 'react';
import { AtSign, Hash, Smile, Type, Users } from 'lucide-react';
import './PostComposer.css';

const FEELINGS = ['Inspired', 'Excited', 'Grateful', 'Adventurous', 'Focused'];

export default function PostComposer({
  user,
  friends = [],
  inputRef,
  onCreatePost,
  isSubmitting = false,
}) {
  const [content, setContent] = useState('');
  const [feeling, setFeeling] = useState('');
  const [taggedFriends, setTaggedFriends] = useState([]);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [showFeelingPicker, setShowFeelingPicker] = useState(false);
  const [localError, setLocalError] = useState('');

  const displayName = user?.name || 'Guru';
  const maxLength = 500;

  const toggleTaggedFriend = (username) => {
    setTaggedFriends((prev) =>
      prev.includes(username)
        ? prev.filter((item) => item !== username)
        : [...prev, username]
    );
  };

  const appendHashtag = () => {
    setContent((prev) => {
      const prefix = prev && !prev.endsWith(' ') ? `${prev} ` : prev;
      return `${prefix}#`;
    });
    inputRef?.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      setLocalError('Write something to share a text post.');
      return;
    }

    setLocalError('');
    const success = await onCreatePost({
      content: trimmed,
      feeling,
      taggedUsers: taggedFriends,
    });

    if (success) {
      setContent('');
      setFeeling('');
      setTaggedFriends([]);
      setShowTagPicker(false);
      setShowFeelingPicker(false);
    }
  };

  return (
    <section className="sm-card sm-composer-card" aria-label="Create text post">
      <form onSubmit={handleSubmit}>
        <div className="sm-composer-top">
          <textarea
            ref={inputRef}
            className="sm-composer-input"
            rows={2}
            maxLength={maxLength}
            placeholder={`What's on your mind, ${displayName}? (Text-only posts)`}
            aria-label="What's on your mind"
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (localError) setLocalError('');
            }}
          />
        </div>

        {(feeling || taggedFriends.length > 0) && (
          <div className="sm-composer-meta-pills">
            {feeling && (
              <span className="sm-meta-chip">
                Feeling {feeling}
                <button
                  type="button"
                  aria-label="Remove feeling"
                  onClick={() => setFeeling('')}
                >
                  ×
                </button>
              </span>
            )}
            {taggedFriends.map((username) => (
              <span key={username} className="sm-meta-chip">
                @{username}
                <button
                  type="button"
                  aria-label={`Remove ${username}`}
                  onClick={() => toggleTaggedFriend(username)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {showTagPicker && (
          <div className="sm-picker-tray" role="group" aria-label="Tag friends">
            {friends.map((friend) => {
              const selected = taggedFriends.includes(friend.username);
              return (
                <button
                  key={friend.id}
                  type="button"
                  className={`sm-picker-chip ${selected ? 'is-selected' : ''}`}
                  onClick={() => toggleTaggedFriend(friend.username)}
                >
                  <AtSign size={12} />
                  <span>{friend.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {showFeelingPicker && (
          <div className="sm-picker-tray" role="group" aria-label="Choose feeling">
            {FEELINGS.map((item) => (
              <button
                key={item}
                type="button"
                className={`sm-picker-chip ${feeling === item ? 'is-selected' : ''}`}
                onClick={() => setFeeling((prev) => (prev === item ? '' : item))}
              >
                {item}
              </button>
            ))}
          </div>
        )}

        {localError && (
          <p className="sm-composer-error" role="alert">
            {localError}
          </p>
        )}

        <div className="sm-composer-actions">
          <div className="sm-composer-tools">
            <span className="sm-text-only-badge" title="Posts support text only">
              <Type size={14} />
              <span>Text Only</span>
            </span>

            <button
              type="button"
              className={`sm-tool-btn ${showTagPicker ? 'is-active' : ''}`}
              onClick={() => {
                setShowTagPicker((prev) => !prev);
                setShowFeelingPicker(false);
              }}
            >
              <Users size={15} />
              <span>Tag Friends</span>
            </button>

            <button
              type="button"
              className={`sm-tool-btn ${showFeelingPicker ? 'is-active' : ''}`}
              onClick={() => {
                setShowFeelingPicker((prev) => !prev);
                setShowTagPicker(false);
              }}
            >
              <Smile size={15} />
              <span>Feeling</span>
            </button>

            <button
              type="button"
              className="sm-tool-btn"
              onClick={appendHashtag}
            >
              <Hash size={15} />
              <span>Hashtag</span>
            </button>
          </div>

          <div className="sm-composer-submit-wrap">
            <span className="sm-char-count">
              {content.length}/{maxLength}
            </span>
            <button
              type="submit"
              className="sm-post-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
