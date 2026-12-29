import { Hash, Plus } from 'lucide-react';
import UserAvatar from '../Layout/UserAvatar';
import './ProfileSidebar.css';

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
          <UserAvatar
            name={displayName}
            avatarUrl={user?.avatar_url}
            size={44}
            isOnline
            ring
          />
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
                    <UserAvatar
                      name={friend.name || friend.username}
                      avatarUrl={friend.avatar_url}
                      size={36}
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
