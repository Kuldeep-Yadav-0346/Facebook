import { Hash, Plus } from 'lucide-react';
import { resolveMediaUrl } from '../../api/AxiosClient';
import './ProfileSidebar.css';

function FriendAvatar({
  name,
  avatarUrl,
  shirt = '#3B82F6',
  female = false,
  isOnline = true,
}) {
  const safeAvatar = resolveMediaUrl(avatarUrl);
  return (
    <div className="sm-sidebar-avatar">
      {safeAvatar ? (
        <img
          src={safeAvatar}
          alt={name}
          style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
        />
      ) : (
        <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
          {female && (
            <path
              d="M24 46 C24 18, 76 18, 76 46 L80 82 C68 86, 32 86, 20 82 Z"
              fill="#1E2430"
            />
          )}
          <path d="M16 100 C16 75, 84 75, 84 100 Z" fill={shirt} />
          <rect x="41" y="60" width="18" height="20" rx="6" fill="#F1C27D" />
          <circle cx="50" cy="44" r="21" fill="#F1C27D" />
          <path
            d={
              female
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
      <span
        className={`sm-sidebar-status-dot ${isOnline ? 'is-online' : 'is-offline'}`}
        title={`${name} is ${isOnline ? 'online' : 'offline'}`}
      />
    </div>
  );
}

export default function ProfileSidebar({
  user,
  stats = { friendsCount: 0, groupsCount: 0, postsCount: 0 },
  onlineFriends = [],
  onlineUserIds = [],
  trendingHashtags = [],
  activeHashtag,
  onSelectHashtag,
  onOpenCreateGroup,
  onSelectFriend,
  onOpenProfile,
}) {
  const displayName = user?.name || 'Member';
  const displayHandle = user?.username ? `@${user.username}` : '@member';

  return (
    <aside className="sm-left-sidebar">
      <section className="sm-card sm-profile-card">
        <div
          className="sm-profile-head"
          onClick={onOpenProfile}
          role={onOpenProfile ? 'button' : undefined}
          tabIndex={onOpenProfile ? 0 : undefined}
          onKeyDown={(e) => {
            if (onOpenProfile && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onOpenProfile();
            }
          }}
          style={onOpenProfile ? { cursor: 'pointer' } : undefined}
        >
          <FriendAvatar name={displayName} avatarUrl={user?.avatar_url} shirt="#3B82F6" />
          <div className="sm-profile-meta">
            <h2>{displayName}</h2>
            <p>{displayHandle}</p>
          </div>
        </div>

        <div className="sm-profile-stats">
          <div className="sm-stat-item">
            <strong>{stats.friendsCount}</strong>
            <span>Friends</span>
          </div>
          <div className="sm-stat-item">
            <strong>{stats.groupsCount}</strong>
            <span>Groups</span>
          </div>
          <div className="sm-stat-item">
            <strong>{stats.postsCount}</strong>
            <span>Posts</span>
          </div>
        </div>
      </section>

      <button
        type="button"
        className="sm-create-group-btn"
        onClick={onOpenCreateGroup}
      >
        <Plus size={16} />
        <span>Create Group</span>
      </button>

      <section className="sm-card sm-online-friends-card">
        <h3>Friends</h3>
        {onlineFriends.length === 0 ? (
          <p className="sm-sidebar-empty">No accepted friends yet. Find people in Friends!</p>
        ) : (
          <ul className="sm-online-list">
            {onlineFriends.slice(0, 6).map((friend) => {
              const friendOnline = onlineUserIds.includes(friend.friend_user_id);
              return (
                <li key={friend.friend_user_id || friend.id}>
                  <button
                    type="button"
                    className="sm-online-friend-btn"
                    onClick={() => onSelectFriend?.(friend)}
                  >
                    <FriendAvatar
                      name={friend.name || friend.username}
                      avatarUrl={friend.avatar_url}
                      shirt="#3B82F6"
                      isOnline={friendOnline}
                    />
                    <span className="sm-friend-text">
                      <strong>{friend.name || friend.username}</strong>
                      <span>
                        @{friend.username} • {friendOnline ? 'Online' : 'Offline'}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="sm-card sm-hashtags-card">
        <div className="sm-hashtags-header">
          <h3>Trending Hashtags</h3>
          {activeHashtag && (
            <button
              type="button"
              className="sm-hashtag-reset"
              onClick={() => onSelectHashtag?.(null)}
            >
              Clear
            </button>
          )}
        </div>
        {trendingHashtags.length === 0 ? (
          <p className="sm-sidebar-empty">Include #tags in posts to surface topics here.</p>
        ) : (
          <div className="sm-hashtags-pills">
            {trendingHashtags.map((tag) => {
              const isActive = activeHashtag === tag.tag;
              return (
                <button
                  key={tag.tag}
                  type="button"
                  title={`${tag.count} ${tag.count === 1 ? 'post' : 'posts'}`}
                  className={`sm-hashtag-pill-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => onSelectHashtag?.(isActive ? null : tag.tag)}
                >
                  <Hash size={12} aria-hidden="true" />
                  <span>{tag.tag.replace(/^#/, '')}</span>
                  <span className="sm-hashtag-pill-count">{tag.count}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </aside>
  );
}
