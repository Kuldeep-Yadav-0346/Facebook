import { useState } from 'react';
import { Bell, LogOut, Search, User, X } from 'lucide-react';
import { resolveMediaUrl } from '../../api/AxiosClient';
import './Navbar.css';

function UserAvatarSvg({ name }) {
  const palette = {
    Guru: { shirt: '#3B82F6', hair: '#111827', female: false },
    Tamali: { shirt: '#7C3AED', hair: '#1E2430', female: true },
    Kunal: { shirt: '#3B82F6', hair: '#1E2430', female: false },
    Ankita: { shirt: '#10B981', hair: '#111827', female: true },
    Jeet: { shirt: '#2563EB', hair: '#111827', female: false },
  };
  const style = palette[name] || { shirt: '#3B82F6', hair: '#111827', female: false };

  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      {style.female && (
        <path
          d="M24 46 C24 18, 76 18, 76 46 L80 82 C68 86, 32 86, 20 82 Z"
          fill={style.hair}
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
        fill={style.hair}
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
  );
}

export default function Navbar({
  user,
  searchQuery = '',
  onSearchChange,
  notifications = [],
  onClearNotifications,
  onLogout,
  onNavigateFeed,
  onNavigateProfile,
}) {
  const [showNotifs, setShowNotifs] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const displayName = user?.name || 'Member';
  const displayHandle = user?.username ? `@${user.username}` : '@member';
  const safeAvatar = resolveMediaUrl(user?.avatar_url);

  return (
    <header className="sm-navbar">
      <div className="sm-navbar-inner">
        <button
          type="button"
          className="sm-brand"
          onClick={onNavigateFeed}
          aria-label="Soulmate Home"
        >
          <span className="sm-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 36 36" width="26" height="26">
              <path
                d="M18 30 C18 30 6 22 6 13 C6 8.5 9.5 5.5 13.5 5.5 C15.8 5.5 17.5 6.8 18 8.3 C18.5 6.8 20.2 5.5 22.5 5.5 C26.5 5.5 30 8.5 30 13 C30 22 18 30 18 30 Z"
                fill="none"
                stroke="#3B82F6"
                strokeWidth="2.4"
              />
              <circle cx="12.5" cy="13.5" r="2.3" fill="#60A5FA" />
              <circle cx="23.5" cy="13.5" r="2.3" fill="#60A5FA" />
              <circle cx="18" cy="21" r="2.3" fill="#3B82F6" />
              <line x1="12.5" y1="13.5" x2="18" y2="21" stroke="#60A5FA" strokeWidth="1.5" />
              <line x1="23.5" y1="13.5" x2="18" y2="21" stroke="#60A5FA" strokeWidth="1.5" />
            </svg>
          </span>
          <span className="sm-brand-text">Soulmate</span>
        </button>

        <div className="sm-search-box">
          <Search size={16} className="sm-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="sm-search-input"
            placeholder="Search posts, friends, groups..."
            aria-label="Search posts, friends, groups"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="sm-search-clear"
              aria-label="Clear search"
              onClick={() => onSearchChange?.('')}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="sm-navbar-actions">
          <div className="sm-dropdown-wrap">
            <button
              type="button"
              className="sm-icon-btn"
              aria-label="Notifications"
              aria-expanded={showNotifs}
              onClick={() => {
                setShowNotifs((prev) => !prev);
                setShowMenu(false);
              }}
            >
              <Bell size={18} />
              {notifications.length > 0 && <span className="sm-notif-dot" />}
            </button>

            {showNotifs && (
              <div className="sm-popover sm-notif-popover" role="region" aria-label="Notifications">
                <div className="sm-popover-head">
                  <span>Notifications</span>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      className="sm-popover-link"
                      onClick={onClearNotifications}
                    >
                      Clear all
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="sm-popover-empty">You are all caught up.</p>
                ) : (
                  <ul className="sm-notif-list">
                    {notifications.map((item) => (
                      <li key={item.id} className="sm-notif-item">
                        <p>{item.text}</p>
                        <span>{item.time}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="sm-dropdown-wrap">
            <button
              type="button"
              className="sm-user-pill"
              aria-label="Account menu"
              aria-expanded={showMenu}
              onClick={() => {
                setShowMenu((prev) => !prev);
                setShowNotifs(false);
              }}
            >
              <span className="sm-user-pill-avatar">
                {safeAvatar ? (
                  <img
                    src={safeAvatar}
                    alt={displayName}
                    style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <UserAvatarSvg name={displayName} />
                )}
                <span className="sm-online-indicator" />
              </span>
              <span className="sm-user-pill-meta">
                <strong>{displayName}</strong>
                <span>{displayHandle}</span>
              </span>
            </button>

            {showMenu && (
              <div className="sm-popover sm-user-popover" role="menu">
                <div className="sm-user-popover-info">
                  <strong>{displayName}</strong>
                  <span>{user?.email || ''}</span>
                </div>
                {onNavigateProfile && (
                  <button
                    type="button"
                    className="sm-profile-menu-btn"
                    role="menuitem"
                    onClick={() => {
                      setShowMenu(false);
                      onNavigateProfile();
                    }}
                  >
                    <User size={15} />
                    <span>My Profile</span>
                  </button>
                )}
                <button
                  type="button"
                  className="sm-logout-btn"
                  role="menuitem"
                  onClick={() => {
                    setShowMenu(false);
                    onLogout?.();
                  }}
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
