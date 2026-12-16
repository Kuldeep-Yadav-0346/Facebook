import { useState } from 'react';
import { Search, UserCheck, UserMinus, UserPlus } from 'lucide-react';
import './FriendsPanel.css';

export default function FriendsPanel({
  friends = [],
  searchQuery = '',
  onAddFriend,
  onDeleteFriend,
  onSearchFriends,
  onToggleFavorite,
}) {
  const [newFriendInput, setNewFriendInput] = useState('');
  const [localSearch, setLocalSearch] = useState('');
  const [formError, setFormError] = useState('');

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredFriends = friends.filter((friend) => {
    if (!combinedQuery) return true;
    return (
      friend.name.toLowerCase().includes(combinedQuery) ||
      friend.username.toLowerCase().includes(combinedQuery)
    );
  });

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const trimmed = newFriendInput.trim();
    if (!trimmed) {
      setFormError('Enter a username or email to add a friend.');
      return;
    }
    setFormError('');
    const ok = await onAddFriend(trimmed);
    if (ok) {
      setNewFriendInput('');
    }
  };

  const handleSearchChange = (value) => {
    setLocalSearch(value);
    onSearchFriends?.(value);
  };

  return (
    <section className="sm-friends-panel" aria-label="Friends management">
      <div className="sm-card sm-friends-header-card">
        <div>
          <h2>Friends</h2>
          <p>Manage your Soulmate connections and discover people nearby.</p>
        </div>

        <form className="sm-add-friend-form" onSubmit={handleAddSubmit}>
          <input
            type="text"
            placeholder="Add friend by @username or email..."
            aria-label="Add friend by username or email"
            value={newFriendInput}
            onChange={(e) => {
              setNewFriendInput(e.target.value);
              if (formError) setFormError('');
            }}
          />
          <button type="submit">
            <UserPlus size={15} />
            <span>Add Friend</span>
          </button>
        </form>
        {formError && (
          <p className="sm-friends-error" role="alert">
            {formError}
          </p>
        )}
      </div>

      <div className="sm-card">
        <div className="sm-friends-search-bar">
          <Search size={15} />
          <input
            type="search"
            placeholder="Filter your friends..."
            aria-label="Filter your friends"
            value={localSearch}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>

        {filteredFriends.length === 0 ? (
          <p className="sm-friends-empty">No friends match your search.</p>
        ) : (
          <ul className="sm-friends-grid">
            {filteredFriends.map((friend) => (
              <li key={friend.id} className="sm-friend-tile">
                <div className="sm-friend-tile-info">
                  <span
                    className={`sm-friend-dot ${friend.online ? 'is-online' : ''}`}
                  />
                  <div>
                    <strong>{friend.name}</strong>
                    <span>@{friend.username}</span>
                  </div>
                </div>

                <div className="sm-friend-tile-actions">
                  <button
                    type="button"
                    className={`sm-friend-chip-btn ${friend.isClose ? 'is-active' : ''}`}
                    onClick={() => onToggleFavorite?.(friend)}
                    title="Toggle close friend"
                  >
                    <UserCheck size={14} />
                    <span>{friend.isClose ? 'Close' : 'Friend'}</span>
                  </button>
                  <button
                    type="button"
                    className="sm-friend-remove-btn"
                    aria-label={`Remove ${friend.name}`}
                    onClick={() => onDeleteFriend?.(friend.id)}
                  >
                    <UserMinus size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
