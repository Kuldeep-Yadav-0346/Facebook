import { useState } from 'react';
import {
  Ban,
  Check,
  Search,
  ShieldOff,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import UserAvatar from '../Layout/UserAvatar';
import './FriendsPanel.css';

export default function FriendsPanel({
  currentUserId,
  acceptedFriends = [],
  pendingRequests = [],
  blockedUsers = [],
  onlineUserIds = [],
  searchResults = [],
  searchQuery = '',
  searching = false,
  actionLoading = false,
  onSearchPeople,
  onSendFriendRequest,
  onReRequestFriend,
  onAcceptRequest,
  onDeclineRequest,
  onBlockUser,
  onRemoveFriend,
}) {
  const [discoverInput, setDiscoverInput] = useState('');
  const [localFilter, setLocalFilter] = useState('');
  const [activeBucket, setActiveBucket] = useState('accepted');
  const [formError, setFormError] = useState('');

  const handleDiscoverSubmit = async (e) => {
    e.preventDefault();
    const trimmed = discoverInput.trim();
    if (!trimmed) {
      setFormError('Enter a name or @username to find people.');
      return;
    }
    setFormError('');
    await onSearchPeople?.(trimmed);
  };

  const normalizedFilter = localFilter.trim().toLowerCase();
  const filterList = (list) =>
    list.filter((person) => {
      if (!normalizedFilter) return true;
      return (
        (person.name || '').toLowerCase().includes(normalizedFilter) ||
        (person.username || '').toLowerCase().includes(normalizedFilter)
      );
    });

  const filteredAccepted = filterList(acceptedFriends);
  const filteredPending = filterList(pendingRequests);
  const filteredBlocked = filterList(blockedUsers);

  const incomingPending = filteredPending.filter(
    (req) => req.receiver_id === currentUserId
  );
  const outgoingPending = filteredPending.filter(
    (req) => req.requester_id === currentUserId
  );

  return (
    <section className="sm-friends-panel" aria-label="Friends management">
      <div className="sm-card sm-friends-header-card">
        <div>
          <h2>Friends & Connections</h2>
          <p>Discover people on Soulmate, manage requests, and organize your network.</p>
        </div>

        <form className="sm-add-friend-form" onSubmit={handleDiscoverSubmit}>
          <input
            type="text"
            placeholder="Search people by name or username..."
            aria-label="Search people by name or username"
            value={discoverInput}
            onChange={(e) => {
              setDiscoverInput(e.target.value);
              if (formError) setFormError('');
            }}
          />
          <button type="submit" disabled={searching}>
            <Search size={15} />
            <span>{searching ? 'Searching...' : 'Find People'}</span>
          </button>
        </form>
        {formError && (
          <p className="sm-friends-error" role="alert">
            {formError}
          </p>
        )}

        {searchQuery && (
          <div className="sm-search-results-block">
            <div className="sm-search-results-head">
              <strong>Results for "{searchQuery}"</strong>
              <span>{searchResults.length} found</span>
            </div>

            {searchResults.length === 0 ? (
              <p className="sm-friends-empty">No matching users found.</p>
            ) : (
              <ul className="sm-friends-grid">
                {searchResults.map((person) => {
                  const status = person.friendship_status;
                  const isRequester = person.requester_id === currentUserId;
                  return (
                    <li key={person.id} className="sm-friend-tile">
                      <div className="sm-friend-tile-info">
                        <UserAvatar
                          name={person.name || person.username}
                          avatarUrl={person.avatar_url}
                          size={36}
                          isOnline={status === 'accepted' ? onlineUserIds.includes(person.id) : null}
                        />
                        <div className="sm-friend-tile-text">
                          <strong>{person.name}</strong>
                          <span>@{person.username}</span>
                        </div>
                      </div>

                      <div className="sm-friend-tile-actions">
                        {!status ? (
                          <button
                            type="button"
                            className="sm-friend-chip-btn is-active"
                            disabled={actionLoading}
                            onClick={() => onSendFriendRequest?.(person.id)}
                          >
                            <UserPlus size={14} />
                            <span>Add</span>
                          </button>
                        ) : status === 'declined' ? (
                          <button
                            type="button"
                            className="sm-friend-chip-btn is-active"
                            disabled={actionLoading}
                            onClick={() =>
                              onReRequestFriend?.({
                                id: person.friendship_id,
                                friend_id: person.id,
                              })
                            }
                          >
                            <UserPlus size={14} />
                            <span>Add Again</span>
                          </button>
                        ) : status === 'pending' && !isRequester ? (
                          <button
                            type="button"
                            className="sm-friend-chip-btn is-active"
                            disabled={actionLoading}
                            onClick={() =>
                              onAcceptRequest?.({
                                id: person.friendship_id,
                                friend_id: person.id,
                              })
                            }
                          >
                            <Check size={14} />
                            <span>Accept</span>
                          </button>
                        ) : (
                          <span className="sm-friend-status-pill">{status}</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="sm-card">
        <div className="sm-friends-tabs" role="tablist" aria-label="Friend lists">
          <button
            type="button"
            role="tab"
            aria-selected={activeBucket === 'accepted'}
            className={`sm-friends-tab ${activeBucket === 'accepted' ? 'is-active' : ''}`}
            onClick={() => setActiveBucket('accepted')}
          >
            Connected ({acceptedFriends.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeBucket === 'pending'}
            className={`sm-friends-tab ${activeBucket === 'pending' ? 'is-active' : ''}`}
            onClick={() => setActiveBucket('pending')}
          >
            Requests ({pendingRequests.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeBucket === 'blocked'}
            className={`sm-friends-tab ${activeBucket === 'blocked' ? 'is-active' : ''}`}
            onClick={() => setActiveBucket('blocked')}
          >
            Blocked ({blockedUsers.length})
          </button>
        </div>

        <div className="sm-friends-search-bar">
          <Search size={15} />
          <input
            type="search"
            placeholder="Filter this list..."
            aria-label="Filter friends list"
            value={localFilter}
            onChange={(e) => setLocalFilter(e.target.value)}
          />
        </div>

        {activeBucket === 'accepted' && (
          <>
            {filteredAccepted.length === 0 ? (
              <p className="sm-friends-empty">
                No accepted friends yet. Search above to send a friend request!
              </p>
            ) : (
              <ul className="sm-friends-grid">
                {filteredAccepted.map((friend) => {
                  const isFriendOnline = onlineUserIds.includes(friend.friend_user_id);
                  return (
                  <li key={friend.friendship_id || friend.friend_user_id} className="sm-friend-tile">
                    <div className="sm-friend-tile-info">
                      <UserAvatar
                        name={friend.name || friend.username}
                        avatarUrl={friend.avatar_url}
                        size={36}
                        isOnline={isFriendOnline}
                      />
                      <div className="sm-friend-tile-text">
                        <strong>{friend.name || friend.username}</strong>
                        <span>
                          @{friend.username} • {isFriendOnline ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    </div>

                    <div className="sm-friend-tile-actions">
                      <button
                        type="button"
                        className="sm-friend-chip-btn"
                        title="Block user"
                        onClick={() =>
                          onBlockUser?.({
                            id: friend.friendship_id,
                            friend_id: friend.friend_user_id,
                          })
                        }
                      >
                        <Ban size={13} />
                        <span>Block</span>
                      </button>
                      <button
                        type="button"
                        className="sm-friend-remove-btn"
                        aria-label={`Remove ${friend.name || friend.username}`}
                        title="Unfriend"
                        onClick={() =>
                          onRemoveFriend?.({
                            id: friend.friendship_id,
                            friend_id: friend.friend_user_id,
                          })
                        }
                      >
                        <UserMinus size={14} />
                      </button>
                    </div>
                  </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

        {activeBucket === 'pending' && (
          <div className="sm-pending-sections">
            <div>
              <h4 className="sm-subbucket-title">
                Incoming Requests ({incomingPending.length})
              </h4>
              {incomingPending.length === 0 ? (
                <p className="sm-friends-empty">No incoming friend requests.</p>
              ) : (
                <ul className="sm-friends-grid">
                  {incomingPending.map((req) => (
                    <li key={req.friendship_id} className="sm-friend-tile">
                      <div className="sm-friend-tile-info">
                        <UserAvatar
                          name={req.name || req.username}
                          avatarUrl={req.avatar_url}
                          size={36}
                        />
                        <div className="sm-friend-tile-text">
                          <strong>{req.name || req.username}</strong>
                          <span>@{req.username}</span>
                        </div>
                      </div>
                      <div className="sm-friend-tile-actions">
                        <button
                          type="button"
                          className="sm-friend-chip-btn is-active"
                          onClick={() =>
                            onAcceptRequest?.({
                              id: req.friendship_id,
                              friend_id: req.friend_user_id,
                            })
                          }
                        >
                          <Check size={14} />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          className="sm-friend-remove-btn"
                          aria-label="Decline request"
                          onClick={() =>
                            onDeclineRequest?.({
                              id: req.friendship_id,
                              friend_id: req.friend_user_id,
                            })
                          }
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h4 className="sm-subbucket-title">
                Sent Requests ({outgoingPending.length})
              </h4>
              {outgoingPending.length === 0 ? (
                <p className="sm-friends-empty">No outgoing pending requests.</p>
              ) : (
                <ul className="sm-friends-grid">
                  {outgoingPending.map((req) => (
                    <li key={req.friendship_id} className="sm-friend-tile">
                      <div className="sm-friend-tile-info">
                        <UserAvatar
                          name={req.name || req.username}
                          avatarUrl={req.avatar_url}
                          size={36}
                        />
                        <div className="sm-friend-tile-text">
                          <strong>{req.name || req.username}</strong>
                          <span>@{req.username}</span>
                        </div>
                      </div>
                      <div className="sm-friend-tile-actions">
                        <button
                          type="button"
                          className="sm-friend-remove-btn"
                          aria-label="Cancel friend request"
                          title="Cancel request"
                          onClick={() =>
                            onRemoveFriend?.({
                              id: req.friendship_id,
                              friend_id: req.friend_user_id,
                            })
                          }
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {activeBucket === 'blocked' && (
          <>
            {filteredBlocked.length === 0 ? (
              <p className="sm-friends-empty">No blocked users.</p>
            ) : (
              <ul className="sm-friends-grid">
                {filteredBlocked.map((person) => (
                  <li key={person.friendship_id} className="sm-friend-tile">
                    <div className="sm-friend-tile-info">
                      <UserAvatar
                        name={person.name || person.username}
                        avatarUrl={person.avatar_url}
                        size={36}
                      />
                      <div className="sm-friend-tile-text">
                        <strong>{person.name || person.username}</strong>
                        <span>@{person.username}</span>
                      </div>
                    </div>
                    <div className="sm-friend-tile-actions">
                      <button
                        type="button"
                        className="sm-friend-chip-btn"
                        onClick={() =>
                          onRemoveFriend?.({
                            id: person.friendship_id,
                            friend_id: person.friend_user_id,
                          })
                        }
                      >
                        <ShieldOff size={13} />
                        <span>Unblock</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  );
}
