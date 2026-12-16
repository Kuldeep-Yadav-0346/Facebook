import { useRef, useState } from 'react';
import {
  AtSign,
  FileText,
  Film,
  Image as ImageIcon,
  LogOut,
  Music,
  Paperclip,
  Plus,
  Send,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import './GroupsPanel.css';

function classifyMediaType(mimeType = '', fileName = '') {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  const lower = fileName.toLowerCase();
  if (/\.(png|jpe?g|gif|webp|svg)$/.test(lower)) return 'image';
  if (/\.(mp4|webm|mov)$/.test(lower)) return 'video';
  if (/\.(mp3|wav|ogg|m4a)$/.test(lower)) return 'audio';
  return 'file';
}

function MediaAttachmentPreview({ media, onRemove }) {
  const Icon =
    media.type === 'image'
      ? ImageIcon
      : media.type === 'video'
      ? Film
      : media.type === 'audio'
      ? Music
      : FileText;

  return (
    <div className="sm-media-chip">
      {media.type === 'image' && media.url ? (
        <img src={media.url} alt={media.name} className="sm-media-thumb" />
      ) : (
        <Icon size={15} className="sm-media-icon" />
      )}
      <div className="sm-media-chip-meta">
        <strong>{media.name}</strong>
        <span>{media.type.toUpperCase()}</span>
      </div>
      {onRemove && (
        <button
          type="button"
          className="sm-media-remove"
          aria-label={`Remove ${media.name}`}
          onClick={() => onRemove(media.id)}
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

function MessageMediaList({ attachments = [] }) {
  if (attachments.length === 0) return null;
  return (
    <div className="sm-msg-media-list">
      {attachments.map((media) => {
        if (media.type === 'image' && media.url) {
          return (
            <div key={media.id} className="sm-msg-media-card">
              <img src={media.url} alt={media.name} className="sm-msg-image" />
              <span className="sm-msg-media-caption">{media.name}</span>
            </div>
          );
        }
        if (media.type === 'video' && media.url) {
          return (
            <div key={media.id} className="sm-msg-media-card">
              <video controls src={media.url} className="sm-msg-video" />
              <span className="sm-msg-media-caption">{media.name}</span>
            </div>
          );
        }
        if (media.type === 'audio' && media.url) {
          return (
            <div key={media.id} className="sm-msg-media-card">
              <audio controls src={media.url} className="sm-msg-audio" />
              <span className="sm-msg-media-caption">{media.name}</span>
            </div>
          );
        }
        return (
          <div key={media.id} className="sm-msg-file-pill">
            <FileText size={14} />
            <span>{media.name}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function GroupsPanel({
  variant = 'sidebar',
  groups = [],
  suggestedGroups = [],
  activeGroupId,
  onSelectGroup,
  messages = [],
  members = [],
  onSendGroupMessage,
  onDeleteGroupMessage,
  onJoinGroup,
  onExitGroup,
  onOpenCreateGroup,
  onTagMember,
  onPromoteMember,
  onRemoveMember,
}) {
  const [draftText, setDraftText] = useState('');
  const [pendingMedia, setPendingMedia] = useState([]);
  const [showMembers, setShowMembers] = useState(false);
  const [showTagBar, setShowTagBar] = useState(false);
  const fileInputRef = useRef(null);

  const activeGroup =
    groups.find((g) => g.id === activeGroupId) || groups[0] || null;

  const handleFilesSelected = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const mapped = files.map((file, idx) => ({
      id: `media-${Date.now()}-${idx}`,
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      type: classifyMediaType(file.type, file.name),
      url:
        typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
          ? URL.createObjectURL(file)
          : '',
      file,
    }));

    setPendingMedia((prev) => [...prev, ...mapped]);
    e.target.value = '';
  };

  const handleRemovePendingMedia = (mediaId) => {
    setPendingMedia((prev) => prev.filter((item) => item.id !== mediaId));
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeGroup) return;
    const trimmed = draftText.trim();
    if (!trimmed && pendingMedia.length === 0) return;

    const ok = await onSendGroupMessage?.({
      groupId: activeGroup.id,
      text: trimmed,
      media: pendingMedia,
    });

    if (ok) {
      setDraftText('');
      setPendingMedia([]);
      setShowTagBar(false);
    }
  };

  const handleQuickTag = async (member) => {
    if (!activeGroup) return;
    setDraftText((prev) => `${prev}${prev ? ' ' : ''}@${member.username} `);
    await onTagMember?.(activeGroup.id, member.username);
  };

  const chatCard = (
    <section className="sm-card sm-active-group-card" aria-label="Active Group Chat">
      <div className="sm-group-chat-head">
        <div className="sm-group-title-wrap">
          <span className="sm-group-badge-icon">
            <Users size={16} />
          </span>
          <div>
            <span className="sm-group-kicker">Active Group:</span>
            <h3>{activeGroup ? activeGroup.name : 'Weekend Explorers 🚀'}</h3>
          </div>
        </div>

        <div className="sm-group-head-actions">
          <div className="sm-member-stack" aria-hidden="true">
            <span className="sm-stack-dot is-blue">K</span>
            <span className="sm-stack-dot is-purple">T</span>
            <span className="sm-stack-dot is-emerald">A</span>
          </div>
          {variant === 'full' && activeGroup && (
            <button
              type="button"
              className={`sm-group-members-toggle ${showMembers ? 'is-active' : ''}`}
              onClick={() => setShowMembers((prev) => !prev)}
            >
              <Shield size={14} />
              <span>Members ({members.length})</span>
            </button>
          )}
        </div>
      </div>

      {variant === 'full' && showMembers && activeGroup && (
        <div className="sm-group-members-drawer">
          <div className="sm-members-drawer-head">
            <strong>Group Members</strong>
            <button
              type="button"
              className="sm-exit-group-btn"
              onClick={() => onExitGroup?.(activeGroup.id)}
            >
              <LogOut size={13} />
              <span>Exit Group</span>
            </button>
          </div>
          <ul className="sm-members-list">
            {members.map((member) => (
              <li key={member.id} className="sm-member-row">
                <div>
                  <strong>{member.name}</strong>
                  <span>
                    @{member.username} • {member.role}
                  </span>
                </div>
                <div className="sm-member-row-actions">
                  {member.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => onPromoteMember?.(activeGroup.id, member.id)}
                    >
                      Make Admin
                    </button>
                  )}
                  <button
                    type="button"
                    className="is-danger"
                    onClick={() => onRemoveMember?.(activeGroup.id, member.id)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="sm-group-messages-list">
        {messages.map((msg) => (
          <div key={msg.id} className="sm-group-msg-row">
            <div className="sm-group-msg-avatar">
              {msg.senderName.slice(0, 1)}
            </div>
            <div className="sm-group-msg-content">
              <div className="sm-group-msg-meta">
                <span>{msg.senderName}</span>
                {msg.isOwn && onDeleteGroupMessage && (
                  <button
                    type="button"
                    aria-label="Delete group message"
                    onClick={() => onDeleteGroupMessage(activeGroup?.id, msg.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
              {msg.text && <div className="sm-group-bubble">{msg.text}</div>}
              <MessageMediaList attachments={msg.media} />
            </div>
          </div>
        ))}
      </div>

      {showTagBar && members.length > 0 && (
        <div className="sm-group-tag-bar">
          {members.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => handleQuickTag(member)}
            >
              @{member.username}
            </button>
          ))}
        </div>
      )}

      {pendingMedia.length > 0 && (
        <div className="sm-pending-media-tray">
          {pendingMedia.map((media) => (
            <MediaAttachmentPreview
              key={media.id}
              media={media}
              onRemove={handleRemovePendingMedia}
            />
          ))}
        </div>
      )}

      <form className="sm-group-composer" onSubmit={handleSend}>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
          aria-label="Attach group media"
          className="sm-hidden-file-input"
          onChange={handleFilesSelected}
        />

        <div className="sm-group-composer-tools">
          <button
            type="button"
            className="sm-group-media-btn"
            title="Attach Image, Video, Audio, or File"
            aria-label="Attach media"
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip size={15} />
          </button>
          <button
            type="button"
            className={`sm-group-media-btn ${showTagBar ? 'is-active' : ''}`}
            title="Tag member"
            aria-label="Tag group member"
            onClick={() => setShowTagBar((prev) => !prev)}
          >
            <AtSign size={15} />
          </button>
        </div>

        <input
          type="text"
          className="sm-group-input"
          placeholder={`Message ${activeGroup ? activeGroup.name : 'Group'}...`}
          aria-label="Group message input"
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
        />

        <button
          type="submit"
          className="sm-group-send-btn"
          aria-label="Send group message"
        >
          <Send size={15} />
        </button>
      </form>
      <p className="sm-group-media-hint">
        All media supported in groups: images, videos, audio, and files.
      </p>
    </section>
  );

  const suggestedCard = (
    <section className="sm-card sm-suggested-groups-card" aria-label="Suggested Groups">
      <div className="sm-suggested-head">
        <h3>Suggested Groups</h3>
        {variant === 'full' && (
          <button
            type="button"
            className="sm-suggested-create-btn"
            onClick={onOpenCreateGroup}
          >
            <Plus size={14} />
            <span>New Group</span>
          </button>
        )}
      </div>

      <ul className="sm-suggested-list">
        {suggestedGroups.map((group) => (
          <li key={group.id} className="sm-suggested-row">
            <div className="sm-suggested-info">
              <span className="sm-suggested-icon">
                <Users size={15} />
              </span>
              <div>
                <strong>{group.name}</strong>
                <span>{group.membersCount} Active members</span>
              </div>
            </div>
            <button
              type="button"
              className={`sm-join-btn ${group.joined ? 'is-joined' : ''}`}
              onClick={() =>
                group.joined
                  ? onExitGroup?.(group.id)
                  : onJoinGroup?.(group)
              }
            >
              {group.joined ? 'Joined' : 'Join'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  if (variant === 'full') {
    return (
      <div className="sm-groups-full-layout">
        <div className="sm-card sm-groups-switcher-card">
          <div className="sm-groups-switcher-head">
            <h2>Your Groups</h2>
            <button
              type="button"
              className="sm-btn-primary-sm"
              onClick={onOpenCreateGroup}
            >
              <Plus size={14} />
              <span>Create Group</span>
            </button>
          </div>
          <div className="sm-groups-pill-list">
            {groups.map((group) => (
              <button
                key={group.id}
                type="button"
                className={`sm-group-pill ${
                  activeGroup?.id === group.id ? 'is-active' : ''
                }`}
                onClick={() => onSelectGroup?.(group.id)}
              >
                <strong>{group.name}</strong>
                <span>{group.membersCount} members</span>
              </button>
            ))}
          </div>
        </div>

        {chatCard}
        {suggestedCard}
      </div>
    );
  }

  return (
    <aside className="sm-right-sidebar">
      {chatCard}
      {suggestedCard}
    </aside>
  );
}
