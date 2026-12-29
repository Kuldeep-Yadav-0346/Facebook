import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AtSign,
  Check,
  ChevronDown,
  Clock,
  CornerDownRight,
  Expand,
  FileText,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { resolveMediaUrl } from '../../api/AxiosClient';
import groupSocketClient from '../../service/groupSocketClient';
import ImageLightbox from '../Layout/ImageLightbox';
import UserAvatar from '../Layout/UserAvatar';
import './GroupsPanel.css';

function formatMessageTime(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function MediaAttachmentPreview({ media, onPreview, onRemove }) {
  return (
    <div className="sm-pending-media-card">
      {media.type === 'image' && media.previewUrl ? (
        <button
          type="button"
          className="sm-pending-thumb-btn"
          aria-label={`Preview ${media.name} full screen`}
          onClick={onPreview}
        >
          <img src={media.previewUrl} alt={media.name} className="sm-pending-thumb-img" />
          <span className="sm-pending-expand-badge">
            <Expand size={12} />
            <span>Preview</span>
          </span>
        </button>
      ) : (
        <div className="sm-pending-file-chip">
          <FileText size={16} />
          <span>{media.name}</span>
        </div>
      )}

      {onRemove && (
        <button
          type="button"
          className="sm-pending-remove-btn"
          aria-label={`Remove ${media.name}`}
          onClick={onRemove}
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

function MessageMedia({ msg, onOpenImage }) {
  const safeUrl = resolveMediaUrl(msg.media_url);
  if (!safeUrl) return null;

  if (msg.message_type === 'image') {
    return (
      <div className="sm-msg-media-list">
        <button
          type="button"
          className="sm-msg-image-btn"
          aria-label="Open image in full screen"
          onClick={() => onOpenImage?.(safeUrl, msg.sender_name || 'Group image')}
        >
          <img src={safeUrl} alt="Group attachment" className="sm-msg-image" />
          <span className="sm-msg-image-zoom">
            <Expand size={13} />
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="sm-msg-media-list">
      <a
        href={safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="sm-msg-file-pill"
      >
        <FileText size={14} />
        <span>Open attachment</span>
      </a>
    </div>
  );
}

export default function GroupsPanel({
  variant = 'sidebar',
  currentUser,
  groups = [],
  suggestedGroups = [],
  activeGroupId,
  messages = [],
  members = [],
  pendingRequests = [],
  activity = null,
  typingUsers = {},
  acceptedFriends = [],
  socketConnected = false,
  sending = false,
  onSelectGroup,
  onSearchGroups,
  onSendGroupMessage,
  onSendTaggedMessage,
  onEditGroupMessage,
  onDeleteGroupMessage,
  onJoinGroup,
  onRequestJoinPrivate,
  onExitGroup,
  onUpdateGroup,
  onDeleteGroup,
  onOpenCreateGroup,
  onAddMember,
  onPromoteMember,
  onRemoveMember,
  onHandleJoinRequest,
}) {
  const [draftText, setDraftText] = useState('');
  const [pendingMedia, setPendingMedia] = useState(null);
  const [taggedUserIds, setTaggedUserIds] = useState([]);
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [showMembers, setShowMembers] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTagBar, setShowTagBar] = useState(false);
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [privateGroupIdInput, setPrivateGroupIdInput] = useState('');
  const [addMemberUserId, setAddMemberUserId] = useState('');
  const [groupDropdownOpen, setGroupDropdownOpen] = useState(false);
  const [addMemberDropdownOpen, setAddMemberDropdownOpen] = useState(false);

  const [lightboxState, setLightboxState] = useState({
    isOpen: false,
    src: '',
    caption: '',
    index: 0,
    useGallery: false,
  });

  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupDesc, setEditGroupDesc] = useState('');
  const [editGroupPrivate, setEditGroupPrivate] = useState(false);
  const [editGroupProtected, setEditGroupProtected] = useState(false);

  const fileInputRef = useRef(null);
  const typingTimerRef = useRef(null);
  const dragStartYRef = useRef(0);
  const dragStartHeightRef = useRef(270);
  const messagesEndRef = useRef(null);

  const minChatHeight = 180;
  const maxChatHeight = 640;
  const defaultChatHeight = variant === 'full' ? 380 : 280;

  const [chatHeight, setChatHeight] = useState(() => {
    try {
      const saved = Number(
        window.localStorage?.getItem(`sm_groups_chat_height_${variant}`)
      );
      if (Number.isFinite(saved) && saved >= minChatHeight && saved <= maxChatHeight) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return defaultChatHeight;
  });
  const [isResizingChat, setIsResizingChat] = useState(false);

  const activeGroup =
    groups.find((g) => g.id === activeGroupId) || groups[0] || null;

  const myMembership = members.find((m) => m.user_id === currentUser?.id);
  const myRole = activeGroup?.user_role || myMembership?.role || 'member';
  const isAdmin = myRole === 'admin';

  const chatImageGallery = useMemo(() => {
    return messages
      .filter((m) => m.message_type === 'image' && resolveMediaUrl(m.media_url))
      .map((m) => ({
        src: resolveMediaUrl(m.media_url),
        caption: `${m.sender_name || 'Member'} • ${formatMessageTime(m.created_at)}`,
      }));
  }, [messages]);

  useEffect(() => {
    if (!isResizingChat) return undefined;

    const onMove = (e) => {
      const delta = e.clientY - dragStartYRef.current;
      const next = Math.min(
        maxChatHeight,
        Math.max(minChatHeight, Math.round(dragStartHeightRef.current + delta))
      );
      setChatHeight(next);
    };

    const onUp = () => setIsResizingChat(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isResizingChat]);

  useEffect(() => {
    try {
      window.localStorage?.setItem(
        `sm_groups_chat_height_${variant}`,
        String(chatHeight)
      );
    } catch {
      // Ignore storage errors
    }
  }, [chatHeight, variant]);

  useEffect(() => {
    if (activeGroup) {
      setEditGroupName(activeGroup.name || '');
      setEditGroupDesc(activeGroup.description || '');
      setEditGroupPrivate(Boolean(activeGroup.is_private));
      setEditGroupProtected(Boolean(activity?.is_protected));
    }
  }, [activeGroup, activity?.is_protected]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (pendingMedia?.previewUrl) {
        URL.revokeObjectURL(pendingMedia.previewUrl);
      }
    };
  }, [pendingMedia]);

  const handleFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (pendingMedia?.previewUrl) {
      URL.revokeObjectURL(pendingMedia.previewUrl);
    }
    const isImg = file.type.startsWith('image/');
    const previewUrl = isImg ? URL.createObjectURL(file) : '';
    setPendingMedia({
      name: file.name,
      type: isImg ? 'image' : 'file',
      previewUrl,
      file,
    });
    e.target.value = '';
  };

  const clearPendingMedia = () => {
    if (pendingMedia?.previewUrl) {
      URL.revokeObjectURL(pendingMedia.previewUrl);
    }
    setPendingMedia(null);
  };

  const openChatImageFullscreen = (url, caption) => {
    const idx = chatImageGallery.findIndex((item) => item.src === url);
    setLightboxState({
      isOpen: true,
      src: url,
      caption,
      index: idx >= 0 ? idx : 0,
      useGallery: idx >= 0,
    });
  };

  const openPendingImageFullscreen = () => {
    if (!pendingMedia?.previewUrl) return;
    setLightboxState({
      isOpen: true,
      src: pendingMedia.previewUrl,
      caption: pendingMedia.name,
      index: 0,
      useGallery: false,
    });
  };

  const handleDraftChange = (value) => {
    setDraftText(value);
    if (!activeGroup?.id) return;
    groupSocketClient.emitTyping(activeGroup.id, Boolean(value.trim()));
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      groupSocketClient.emitTyping(activeGroup.id, false);
    }, 1800);
  };

  const toggleTagMember = (member) => {
    const uid = member.user_id;
    const handle = member.username || member.name;
    setTaggedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
    if (!taggedUserIds.includes(uid) && handle) {
      setDraftText((prev) => `${prev}${prev ? ' ' : ''}@${handle} `);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeGroup) return;
    const trimmed = draftText.trim();
    if (!trimmed && !pendingMedia) return;

    groupSocketClient.emitTyping(activeGroup.id, false);

    let ok = false;
    if (taggedUserIds.length > 0 && !pendingMedia && trimmed) {
      ok = await onSendTaggedMessage?.({
        groupId: activeGroup.id,
        content: trimmed,
        taggedUserIds,
        reply_to_id: replyTo?.id || null,
      });
    } else {
      ok = await onSendGroupMessage?.({
        groupId: activeGroup.id,
        content: trimmed || undefined,
        file: pendingMedia?.file || null,
        reply_to_id: replyTo?.id || null,
      });
    }

    if (ok) {
      setDraftText('');
      clearPendingMedia();
      setTaggedUserIds([]);
      setReplyTo(null);
      setShowTagBar(false);
    }
  };

  const handleSaveEditMessage = async (msgId) => {
    const trimmed = editingMsg?.content?.trim();
    if (!trimmed || !activeGroup) return;
    const ok = await onEditGroupMessage?.({
      groupId: activeGroup.id,
      messageId: msgId,
      content: trimmed,
    });
    if (ok) setEditingMsg(null);
  };

  const handleSaveGroupSettings = async (e) => {
    e.preventDefault();
    if (!activeGroup || !editGroupName.trim()) return;
    const ok = await onUpdateGroup?.({
      groupId: activeGroup.id,
      name: editGroupName.trim(),
      description: editGroupDesc.trim(),
      is_private: editGroupPrivate,
      is_protected: editGroupProtected ? 1 : 0,
    });
    if (ok) setShowSettings(false);
  };

  const handleAddMemberSubmit = async (e) => {
    e.preventDefault();
    if (!activeGroup || !addMemberUserId.trim()) return;
    const ok = await onAddMember?.(activeGroup.id, addMemberUserId.trim());
    if (ok) setAddMemberUserId('');
  };

  const activeTypers = Object.entries(typingUsers).filter(
    ([uid]) => uid !== currentUser?.id
  );

  const memberIdsSet = new Set(members.map((m) => m.user_id));
  const addableFriends = acceptedFriends.filter(
    (f) => !memberIdsSet.has(f.friend_user_id)
  );

  const myGroupIds = new Set(groups.map((g) => g.id));
  const isExpandedChat = chatHeight >= 420;

  const selectedFriendToAdd = addableFriends.find(
    (f) => f.friend_user_id === addMemberUserId
  );

  const chatCard = (
    <section
      className={`sm-card sm-active-group-card ${isResizingChat ? 'is-resizing' : ''}`}
      aria-label="Group Chat"
    >
      <div className="sm-group-chat-head">
        <div className="sm-group-title-wrap">
          <span className="sm-group-badge-icon">
            {activeGroup?.is_private ? <Lock size={15} /> : <Users size={15} />}
          </span>
          <div className="sm-group-heading-meta">
            <div className="sm-group-name-line">
              <h3>{activeGroup ? activeGroup.name : 'Messages'}</h3>
              <span
                className={`sm-chat-status-dot ${socketConnected ? 'is-live' : ''}`}
                title={socketConnected ? 'Connected' : 'Reconnecting'}
              />
            </div>
            {activeGroup && (
              <span className="sm-group-subtitle">
                {members.length || activeGroup.member_count || 1} members
                {activeGroup.is_private ? ' • Private' : ''}
              </span>
            )}
          </div>
        </div>

        <div className="sm-group-head-actions">
          {variant === 'sidebar' && groups.length > 1 && onSelectGroup && (
            <div className="sm-custom-select-wrap">
              <button
                type="button"
                className={`sm-custom-select-trigger ${groupDropdownOpen ? 'is-open' : ''}`}
                aria-haspopup="listbox"
                aria-expanded={groupDropdownOpen}
                aria-label="Switch active group"
                onClick={() => setGroupDropdownOpen((prev) => !prev)}
              >
                <span>{activeGroup?.name || 'Select group'}</span>
                <ChevronDown size={13} />
              </button>

              {groupDropdownOpen && (
                <div className="sm-custom-select-menu" role="listbox" aria-label="Your groups">
                  {groups.map((g) => {
                    const isSelected = g.id === activeGroup?.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`sm-custom-select-option ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => {
                          onSelectGroup(g.id);
                          setGroupDropdownOpen(false);
                        }}
                      >
                        <span className="sm-custom-opt-avatar">
                          {(g.name || 'G').slice(0, 1).toUpperCase()}
                        </span>
                        <span className="sm-custom-opt-meta">
                          <strong>
                            {g.is_private && <Lock size={10} />} {g.name}
                          </strong>
                          <small>{g.member_count ?? 1} members</small>
                        </span>
                        {isSelected && <Check size={13} className="sm-custom-opt-check" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {activeGroup && (
            <button
              type="button"
              className="sm-group-members-toggle"
              aria-label={isExpandedChat ? 'Compact chat size' : 'Expand chat size'}
              title={isExpandedChat ? 'Compact chat' : 'Expand chat'}
              onClick={() => setChatHeight(isExpandedChat ? defaultChatHeight : 460)}
            >
              {isExpandedChat ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          )}
          {variant === 'full' && activeGroup && (
            <>
              <button
                type="button"
                className={`sm-group-members-toggle ${showMembers ? 'is-active' : ''}`}
                onClick={() => {
                  setShowMembers((prev) => !prev);
                  setShowSettings(false);
                }}
              >
                <Shield size={14} />
                <span>{members.length || activeGroup.member_count || 0}</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  className={`sm-group-members-toggle ${showSettings ? 'is-active' : ''}`}
                  aria-label="Group settings"
                  onClick={() => {
                    setShowSettings((prev) => !prev);
                    setShowMembers(false);
                  }}
                >
                  <Settings size={14} />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {variant === 'full' && activeGroup && activity && (
        <div className="sm-group-activity-bar">
          <span>
            {activity.is_protected ? (
              <>
                <ShieldCheck size={13} /> Protected
              </>
            ) : activity.will_auto_delete_if_inactive ? (
              <>
                <Clock size={13} /> {activity.hours_remaining}h left to send first message
              </>
            ) : (
              <>{activity.message_count} messages</>
            )}
          </span>
          {activeGroup.description && (
            <span className="sm-group-desc-pill">{activeGroup.description}</span>
          )}
        </div>
      )}

      {variant === 'full' && showSettings && isAdmin && activeGroup && (
        <form className="sm-group-members-drawer" onSubmit={handleSaveGroupSettings}>
          <div className="sm-members-drawer-head">
            <strong>Group Settings</strong>
            <button
              type="button"
              className="sm-exit-group-btn"
              onClick={() => onDeleteGroup?.(activeGroup.id)}
            >
              <Trash2 size={13} />
              <span>Delete</span>
            </button>
          </div>
          <div className="sm-group-settings-fields">
            <input
              type="text"
              placeholder="Group name"
              value={editGroupName}
              onChange={(e) => setEditGroupName(e.target.value)}
            />
            <textarea
              rows={2}
              placeholder="Description"
              value={editGroupDesc}
              onChange={(e) => setEditGroupDesc(e.target.value)}
            />
            <div className="sm-group-settings-toggles">
              <label>
                <input
                  type="checkbox"
                  checked={editGroupPrivate}
                  onChange={(e) => setEditGroupPrivate(e.target.checked)}
                />
                <span>Private</span>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={editGroupProtected}
                  onChange={(e) => setEditGroupProtected(e.target.checked)}
                />
                <span>Protected</span>
              </label>
            </div>
            <button type="submit" className="sm-btn-primary-sm">
              Save Changes
            </button>
          </div>
        </form>
      )}

      {variant === 'full' && showMembers && activeGroup && (
        <div className="sm-group-members-drawer">
          <div className="sm-members-drawer-head">
            <strong>Members ({members.length})</strong>
            <button
              type="button"
              className="sm-exit-group-btn"
              onClick={() => onExitGroup?.(activeGroup.id)}
            >
              <LogOut size={13} />
              <span>Leave</span>
            </button>
          </div>

          {isAdmin && (
            <form className="sm-add-member-row" onSubmit={handleAddMemberSubmit}>
              {addableFriends.length > 0 ? (
                <div className="sm-custom-select-wrap is-full">
                  <button
                    type="button"
                    className={`sm-custom-select-trigger is-full ${
                      addMemberDropdownOpen ? 'is-open' : ''
                    }`}
                    aria-haspopup="listbox"
                    aria-expanded={addMemberDropdownOpen}
                    onClick={() => setAddMemberDropdownOpen((prev) => !prev)}
                  >
                    <span>
                      {selectedFriendToAdd
                        ? `${selectedFriendToAdd.name || selectedFriendToAdd.username} (@${selectedFriendToAdd.username})`
                        : 'Select friend to add...'}
                    </span>
                    <ChevronDown size={13} />
                  </button>

                  {addMemberDropdownOpen && (
                    <div className="sm-custom-select-menu is-full" role="listbox">
                      {addableFriends.map((f) => {
                        const selected = addMemberUserId === f.friend_user_id;
                        return (
                          <button
                            key={f.friend_user_id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            className={`sm-custom-select-option ${selected ? 'is-selected' : ''}`}
                            onClick={() => {
                              setAddMemberUserId(f.friend_user_id);
                              setAddMemberDropdownOpen(false);
                            }}
                          >
                            <span className="sm-custom-opt-avatar">
                              {(f.name || f.username || 'F').slice(0, 1).toUpperCase()}
                            </span>
                            <span className="sm-custom-opt-meta">
                              <strong>{f.name || f.username}</strong>
                              <small>@{f.username}</small>
                            </span>
                            {selected && <Check size={13} className="sm-custom-opt-check" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <input
                  type="text"
                  placeholder="User ID..."
                  value={addMemberUserId}
                  onChange={(e) => setAddMemberUserId(e.target.value)}
                />
              )}
              <button type="submit" className="sm-btn-primary-sm">
                <UserPlus size={13} />
                <span>Add</span>
              </button>
            </form>
          )}

          <ul className="sm-members-list">
            {members.map((member) => {
              const isSelf = member.user_id === currentUser?.id;
              return (
                <li key={member.user_id || member.member_id} className="sm-member-row">
                  <div className="sm-member-identity">
                    <UserAvatar
                      name={member.name || member.username}
                      avatarUrl={member.avatar_url}
                      size={28}
                    />
                    <div className="sm-member-identity-text">
                      <strong>
                        {member.name || member.username}
                        {isSelf ? ' (You)' : ''}
                      </strong>
                      <span>
                        @{member.username || 'member'} • {member.role}
                      </span>
                    </div>
                  </div>
                  {isAdmin && !isSelf && (
                    <div className="sm-member-row-actions">
                      <button
                        type="button"
                        onClick={() =>
                          onPromoteMember?.(
                            activeGroup.id,
                            member.user_id,
                            member.role === 'admin' ? 'member' : 'admin'
                          )
                        }
                      >
                        {member.role === 'admin' ? 'Demote' : 'Admin'}
                      </button>
                      <button
                        type="button"
                        className="is-danger"
                        onClick={() => onRemoveMember?.(activeGroup.id, member.user_id)}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {isAdmin && pendingRequests.length > 0 && (
            <div className="sm-join-requests-box">
              <strong>Join Requests ({pendingRequests.length})</strong>
              <ul className="sm-members-list">
                {pendingRequests.map((req) => (
                  <li key={req.request_id} className="sm-member-row">
                    <div className="sm-member-identity">
                      <UserAvatar
                        name={req.name || req.username}
                        avatarUrl={req.avatar_url}
                        size={28}
                      />
                      <div className="sm-member-identity-text">
                        <strong>{req.name || req.username}</strong>
                        <span>@{req.username}</span>
                      </div>
                    </div>
                    <div className="sm-member-row-actions">
                      <button
                        type="button"
                        onClick={() =>
                          onHandleJoinRequest?.(
                            activeGroup.id,
                            req.request_id,
                            'approved'
                          )
                        }
                      >
                        <Check size={12} /> Approve
                      </button>
                      <button
                        type="button"
                        className="is-danger"
                        onClick={() =>
                          onHandleJoinRequest?.(
                            activeGroup.id,
                            req.request_id,
                            'rejected'
                          )
                        }
                      >
                        Reject
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!activeGroup ? (
        <p className="sm-group-empty-chat">
          Join or create a group to start messaging.
        </p>
      ) : (
        <>
          <div
            className="sm-group-messages-list"
            style={{ height: `${chatHeight}px`, maxHeight: `${chatHeight}px` }}
          >
            {messages.length === 0 ? (
              <p className="sm-group-empty-chat">No messages yet.</p>
            ) : (
              messages.map((msg) => {
                const isOwn = msg.sender_id === currentUser?.id;
                const canDelete = isOwn || isAdmin;
                const isEditingThis = editingMsg?.id === msg.id;
                const memberMatch = members.find((m) => m.user_id === msg.sender_id);
                const senderAvatar = isOwn
                  ? currentUser?.avatar_url
                  : msg.sender_avatar_url || memberMatch?.avatar_url || null;

                return (
                  <div
                    key={msg.id}
                    className={`sm-group-msg-row ${isOwn ? 'is-own' : 'is-other'}`}
                  >
                    {!isOwn && (
                      <UserAvatar
                        name={msg.sender_name || memberMatch?.name || 'Member'}
                        avatarUrl={senderAvatar}
                        size={28}
                      />
                    )}
                    <div className="sm-group-msg-content">
                      <div className="sm-group-msg-meta">
                        <span>
                          {isOwn ? 'You' : msg.sender_name}
                          {msg.created_at ? ` · ${formatMessageTime(msg.created_at)}` : ''}
                          {msg.is_edited ? ' · edited' : ''}
                        </span>
                        <div className="sm-msg-row-actions">
                          <button
                            type="button"
                            aria-label="Reply"
                            onClick={() => setReplyTo(msg)}
                          >
                            <CornerDownRight size={12} />
                          </button>
                          {isOwn && msg.content && (
                            <button
                              type="button"
                              aria-label="Edit message"
                              onClick={() =>
                                setEditingMsg({ id: msg.id, content: msg.content })
                              }
                            >
                              <Pencil size={12} />
                            </button>
                          )}
                          {canDelete && onDeleteGroupMessage && (
                            <button
                              type="button"
                              aria-label="Delete message"
                              onClick={() => onDeleteGroupMessage(activeGroup.id, msg.id)}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>

                      {msg.reply_to_content && (
                        <div className="sm-msg-reply-quote">
                          <span>{msg.reply_to_sender_name || 'Member'}:</span>{' '}
                          {msg.reply_to_content}
                        </div>
                      )}

                      {isEditingThis ? (
                        <div className="sm-msg-edit-inline">
                          <input
                            type="text"
                            value={editingMsg.content}
                            onChange={(e) =>
                              setEditingMsg((prev) => ({
                                ...prev,
                                content: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditMessage(msg.id)}
                          >
                            Save
                          </button>
                          <button type="button" onClick={() => setEditingMsg(null)}>
                            Cancel
                          </button>
                        </div>
                      ) : (
                        msg.content && <div className="sm-group-bubble">{msg.content}</div>
                      )}

                      <MessageMedia msg={msg} onOpenImage={openChatImageFullscreen} />
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <div
            role="separator"
            tabIndex={0}
            aria-orientation="horizontal"
            aria-label="Resize group chat height"
            aria-valuemin={minChatHeight}
            aria-valuemax={maxChatHeight}
            aria-valuenow={chatHeight}
            title="Drag to resize chat height"
            className={`sm-chat-height-resizer ${isResizingChat ? 'is-active' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              dragStartYRef.current = e.clientY;
              dragStartHeightRef.current = chatHeight;
              setIsResizingChat(true);
            }}
            onDoubleClick={() => setChatHeight(defaultChatHeight)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setChatHeight((h) => Math.min(maxChatHeight, h + 24));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setChatHeight((h) => Math.max(minChatHeight, h - 24));
              }
            }}
          >
            <span className="sm-chat-height-grip" />
          </div>

          {activeTypers.length > 0 && (
            <p className="sm-typing-indicator">
              {activeTypers.map(([, name]) => name).join(', ')} typing...
            </p>
          )}

          {replyTo && (
            <div className="sm-reply-banner">
              <span>
                Replying to <strong>{replyTo.sender_name}</strong>: {replyTo.content || 'Media'}
              </span>
              <button
                type="button"
                aria-label="Cancel reply"
                onClick={() => setReplyTo(null)}
              >
                <X size={13} />
              </button>
            </div>
          )}

          {showTagBar && members.length > 0 && (
            <div className="sm-group-tag-bar">
              {members
                .filter((m) => m.user_id !== currentUser?.id)
                .map((member) => {
                  const isTagged = taggedUserIds.includes(member.user_id);
                  return (
                    <button
                      key={member.user_id}
                      type="button"
                      className={isTagged ? 'is-tagged' : ''}
                      onClick={() => toggleTagMember(member)}
                    >
                      @{member.username || member.name}
                    </button>
                  );
                })}
            </div>
          )}

          {pendingMedia && (
            <div className="sm-pending-media-tray">
              <MediaAttachmentPreview
                media={pendingMedia}
                onPreview={openPendingImageFullscreen}
                onRemove={clearPendingMedia}
              />
            </div>
          )}

          <form className="sm-group-composer" onSubmit={handleSend}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
              aria-label="Attach media"
              className="sm-hidden-file-input"
              onChange={handleFileSelected}
            />

            <div className="sm-group-composer-tools">
              <button
                type="button"
                className="sm-group-media-btn"
                title="Attach image or file"
                aria-label="Attach media"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip size={15} />
              </button>
              <button
                type="button"
                className={`sm-group-media-btn ${showTagBar ? 'is-active' : ''}`}
                title="Mention member"
                aria-label="Mention group member"
                onClick={() => setShowTagBar((prev) => !prev)}
              >
                <AtSign size={15} />
              </button>
            </div>

            <input
              type="text"
              className="sm-group-input"
              placeholder={`Message ${activeGroup.name}...`}
              aria-label="Group message input"
              value={draftText}
              onChange={(e) => handleDraftChange(e.target.value)}
            />

            <button
              type="submit"
              className="sm-group-send-btn"
              aria-label="Send message"
              disabled={sending}
            >
              <Send size={15} />
            </button>
          </form>
        </>
      )}
    </section>
  );

  const suggestedCard = (
    <section className="sm-card sm-suggested-groups-card" aria-label="Explore Groups">
      <div className="sm-suggested-head">
        <h3>{variant === 'full' ? 'Explore Groups' : 'Groups'}</h3>
        <button
          type="button"
          className="sm-suggested-create-btn"
          onClick={onOpenCreateGroup}
        >
          <Plus size={14} />
          <span>New</span>
        </button>
      </div>

      {variant === 'full' && (
        <div className="sm-group-discover-controls">
          <div className="sm-group-search-row">
            <Search size={14} />
            <input
              type="search"
              placeholder="Search groups..."
              value={groupSearchQuery}
              onChange={(e) => {
                setGroupSearchQuery(e.target.value);
                onSearchGroups?.(e.target.value);
              }}
            />
          </div>

          <form
            className="sm-private-join-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!privateGroupIdInput.trim()) return;
              onRequestJoinPrivate?.(privateGroupIdInput.trim());
              setPrivateGroupIdInput('');
            }}
          >
            <input
              type="text"
              placeholder="Private group ID..."
              value={privateGroupIdInput}
              onChange={(e) => setPrivateGroupIdInput(e.target.value)}
            />
            <button type="submit">Request</button>
          </form>
        </div>
      )}

      {suggestedGroups.length === 0 ? (
        <p className="sm-group-empty-chat">No groups found.</p>
      ) : (
        <ul className="sm-suggested-list">
          {suggestedGroups.map((group) => {
            const isJoined = myGroupIds.has(group.id);
            return (
              <li key={group.id} className="sm-suggested-row">
                <div className="sm-suggested-info">
                  <span className="sm-suggested-avatar">
                    {(group.name || 'G').slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <strong>{group.name}</strong>
                    <span>{group.member_count ?? 0} members</span>
                  </div>
                </div>
                <button
                  type="button"
                  className={`sm-join-btn ${isJoined ? 'is-joined' : ''}`}
                  onClick={() =>
                    isJoined ? onSelectGroup?.(group.id) : onJoinGroup?.(group.id)
                  }
                >
                  {isJoined ? 'Open' : 'Join'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  const lightbox = (
    <ImageLightbox
      isOpen={lightboxState.isOpen}
      src={lightboxState.src}
      caption={lightboxState.caption}
      gallery={lightboxState.useGallery ? chatImageGallery : []}
      currentIndex={lightboxState.index}
      onChangeIndex={(nextIdx) =>
        setLightboxState((prev) => ({ ...prev, index: nextIdx }))
      }
      onClose={() =>
        setLightboxState((prev) => ({ ...prev, isOpen: false }))
      }
    />
  );

  if (variant === 'full') {
    return (
      <div className="sm-groups-workspace">
        <div className="sm-groups-rail-col">
          <div className="sm-card sm-groups-switcher-card">
            <div className="sm-groups-switcher-head">
              <h2>Chats ({groups.length})</h2>
              <button
                type="button"
                className="sm-btn-primary-sm"
                onClick={onOpenCreateGroup}
              >
                <Plus size={14} />
                <span>New</span>
              </button>
            </div>
            {groups.length === 0 ? (
              <p className="sm-group-empty-chat">No conversations yet.</p>
            ) : (
              <div className="sm-groups-list-stack">
                {groups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    className={`sm-group-row-btn ${
                      activeGroup?.id === group.id ? 'is-active' : ''
                    }`}
                    onClick={() => onSelectGroup?.(group.id)}
                  >
                    <span className="sm-group-row-avatar">
                      {(group.name || 'G').slice(0, 1).toUpperCase()}
                    </span>
                    <span className="sm-group-row-meta">
                      <strong>
                        {group.is_private && <Lock size={11} />} {group.name}
                      </strong>
                      <span>
                        {group.member_count ?? 1} members · {group.user_role || 'member'}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {suggestedCard}
        </div>

        <div className="sm-groups-chat-col">{chatCard}</div>
        {lightbox}
      </div>
    );
  }

  return (
    <aside className="sm-right-sidebar">
      {chatCard}
      {suggestedCard}
      {lightbox}
    </aside>
  );
}
