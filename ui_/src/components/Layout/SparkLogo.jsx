import { useId } from 'react';

export default function SparkLogo({ size = 20, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const gradMainId = `smSparkMain-${uid}`;
  const gradCoreId = `smSparkCore-${uid}`;

  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={gradMainId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="45%" stopColor="var(--sm-accent, #60a5fa)" />
          <stop offset="100%" stopColor="var(--sm-accent-hover, #2563eb)" />
        </linearGradient>
        <radialGradient id={gradCoreId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="65%" stopColor="#bae6fd" stopOpacity="0.9" />
          <stop offset="100%" stopColor="var(--sm-accent, #3b82f6)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer subtle pulse arcs symmetrically centered around (16,16) */}
      <circle
        cx="16"
        cy="16"
        r="12.5"
        fill="none"
        stroke={`url(#${gradMainId})`}
        strokeWidth="1.3"
        strokeDasharray="14 6 5 6"
        strokeLinecap="round"
        opacity="0.72"
      />

      {/* Centered 4-point Spark star */}
      <path
        d="M16 3.5 C17.35 10.65, 21.35 14.65, 28.5 16 C21.35 17.35, 17.35 21.35, 16 28.5 C14.65 21.35, 10.65 17.35, 3.5 16 C10.65 14.65, 14.65 10.65, 16 3.5 Z"
        fill={`url(#${gradMainId})`}
      />

      {/* Inner bright spark core */}
      <circle cx="16" cy="16" r="3.4" fill={`url(#${gradCoreId})`} />

      {/* Accent satellite sparks */}
      <circle cx="24.2" cy="7.8" r="1.3" fill="#e0f2fe" opacity="0.92" />
      <circle cx="7.8" cy="24.2" r="1.1" fill="#93c5fd" opacity="0.85" />
    </svg>
  );
}
