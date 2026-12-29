import { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../../api/AxiosClient';
import './UserAvatar.css';

export const MAX_AVATAR_SIZE_MB = 2;
export const MAX_AVATAR_BYTES = MAX_AVATAR_SIZE_MB * 1024 * 1024;
export const ALLOWED_AVATAR_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

export function validateAvatarFile(file) {
  if (!file) return 'Please choose an image file.';
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return 'Unsupported image format. Use JPG, PNG, WebP, or GIF.';
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return `Avatar file must be ${MAX_AVATAR_SIZE_MB} MB or smaller.`;
  }
  return '';
}

const AVATAR_GRADIENTS = [
  ['#3b82f6', '#1d4ed8'],
  ['#10b981', '#047857'],
  ['#8b5cf6', '#5b21b6'],
  ['#f59e0b', '#b45309'],
  ['#ec4899', '#9d174d'],
  ['#06b6d4', '#0e7490'],
];

const getInitials = (name) => {
  const clean = String(name || 'Member').trim();
  if (!clean) return 'M';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
};

const pickGradient = (seed) => {
  const str = String(seed || 'Member');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % AVATAR_GRADIENTS.length;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
};

export default function UserAvatar({
  name = 'Member',
  avatarUrl = null,
  size = 40,
  isOnline = null,
  ring = false,
  className = '',
  alt,
}) {
  const [imgError, setImgError] = useState(false);
  const resolvedUrl = resolveMediaUrl(avatarUrl);

  useEffect(() => {
    setImgError(false);
  }, [resolvedUrl]);

  const showImage = Boolean(resolvedUrl && !imgError);
  const [gradA, gradB] = pickGradient(name);
  const initials = getInitials(name);
  const fontSize = Math.max(10, Math.round(size * 0.36));

  return (
    <span
      className={`sm-user-avatar ${ring ? 'has-ring' : ''} ${className}`.trim()}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <span
        className="sm-user-avatar-inner"
        style={
          showImage
            ? undefined
            : { background: `linear-gradient(145deg, ${gradA} 0%, ${gradB} 100%)` }
        }
      >
        {showImage ? (
          <img
            src={resolvedUrl}
            alt={alt || name}
            className="sm-user-avatar-img"
            onError={() => setImgError(true)}
          />
        ) : (
          <svg
            viewBox="0 0 40 40"
            width="100%"
            height="100%"
            className="sm-user-avatar-fallback"
            aria-hidden="true"
          >
            <circle cx="20" cy="20" r="18.5" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
            <text
              x="20"
              y="20.5"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#ffffff"
              fontWeight="700"
              fontSize={fontSize * (40 / size)}
              fontFamily="inherit"
            >
              {initials}
            </text>
          </svg>
        )}
      </span>

      {typeof isOnline === 'boolean' && (
        <span
          className={`sm-user-avatar-status ${isOnline ? 'is-online' : 'is-offline'}`}
          title={`${name} is ${isOnline ? 'online' : 'offline'}`}
        />
      )}
    </span>
  );
}
