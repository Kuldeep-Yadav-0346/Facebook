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
          
             <div className='sm-logo-image'> <svg xmlns="http://w3.org" viewBox="0 0 800 680" width="100%" height="100%">
  <defs>
    <linearGradient id="neon-grad-1" x1="15%" y1="15%" x2="85%" y2="85%">
      <stop offset="0%" stop-color="#29e6ff" />
      <stop offset="50%" stop-color="#19a3ff" />
      <stop offset="100%" stop-color="#2b68ff" />
    </linearGradient>

    <linearGradient id="neon-grad-2" x1="85%" y1="15%" x2="15%" y2="85%">
      <stop offset="0%" stop-color="#3bf0ff" />
      <stop offset="50%" stop-color="#189eff" />
      <stop offset="100%" stop-color="#2c66ff" />
    </linearGradient>

    <filter id="neon-glow" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="5" result="blur1" />
      <feGaussianBlur stdDeviation="12" result="blur2" />
      <feMerge>
        <feMergeNode in="blur2" />
        <feMergeNode in="blur1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>

  <g fill="none" stroke="#247bff" stroke-width="5" stroke-linecap="round" stroke-dasharray="14 22" opacity="0.85">
    <ellipse cx="400" cy="340" rx="195" ry="285" />
    <ellipse cx="400" cy="365" rx="370" ry="185" />
  </g>

  
  <g filter="url(#neon-glow)" fill="none" stroke-linecap="round" stroke-linejoin="round">
    

    <path d="M 275 145 
             C 120 110, 65 200, 145 320 
             C 225 440, 420 535, 575 565 
             C 685 585, 735 515, 675 435" 
          stroke="url(#neon-grad-1)" stroke-width="9" />

    
    <path d="M 480 155 
             C 680 95, 755 155, 690 295 
             C 625 435, 370 555, 195 570 
             C 80 580, 55 505, 110 425" 
          stroke="url(#neon-grad-2)" stroke-width="9" />

    <path d="M 110 425
             C 125 365, 175 340, 230 340
             C 275 340, 305 300, 305 260
             C 305 215, 270 185, 230 185
             C 190 185, 155 215, 155 260
             C 155 300, 185 335, 235 345
             C 285 355, 315 395, 315 445
             C 315 480, 295 495, 275 495
             C 255 495, 235 480, 235 445
             C 235 385, 290 330, 395 330
             C 445 330, 475 290, 475 245
             C 475 198, 440 165, 395 165
             C 350 165, 315 198, 315 245
             C 315 290, 345 325, 400 335
             C 470 348, 545 395, 545 450
             C 545 482, 525 498, 505 498
             C 485 498, 465 482, 465 450
             C 465 395, 505 355, 565 345
             C 615 335, 645 300, 645 260
             C 645 215, 610 185, 570 185
             C 530 185, 495 215, 495 260
             C 495 300, 525 340, 570 340
             C 625 340, 665 370, 675 435" 
          stroke="url(#neon-grad-1)" stroke-width="11" />

    
    <circle cx="275" cy="145" r="14" fill="#1da8ff" />
    <circle cx="695" cy="145" r="15" fill="#2ee8ff" />
    <circle cx="110" cy="425" r="15" fill="#28e2ff" />
    <circle cx="675" cy="435" r="14" fill="#237eff" />
    <circle cx="535" cy="555" r="14" fill="#2488ff" />

    <circle cx="575" cy="135" r="8" fill="#2ee8ff" />
    <circle cx="265" cy="560" r="8" fill="#1ca4ff" />
  </g>
</svg>
</div>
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
