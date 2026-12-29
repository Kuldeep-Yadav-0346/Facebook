export default function SoulmateLogo({ size = 26 }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      aria-hidden="true"
      className="sm-orbital-logo-svg"
    >
      <defs>
        <linearGradient id="smOrbGradA" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--sm-accent, #3b82f6)" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      {/* Intersecting Orbital Network Rings */}
      <ellipse
        cx="20"
        cy="20"
        rx="15"
        ry="6.8"
        transform="rotate(-35 20 20)"
        fill="none"
        stroke="url(#smOrbGradA)"
        strokeWidth="1.7"
      />
      <ellipse
        cx="20"
        cy="20"
        rx="15"
        ry="6.8"
        transform="rotate(35 20 20)"
        fill="none"
        stroke="url(#smOrbGradA)"
        strokeWidth="1.7"
      />
      <ellipse
        cx="20"
        cy="20"
        rx="6.8"
        ry="15"
        fill="none"
        stroke="url(#smOrbGradA)"
        strokeWidth="1.5"
        opacity="0.85"
      />
      {/* Interconnected Nodes */}
      <circle cx="20" cy="20" r="3.4" fill="#e0f2fe" />
      <circle cx="20" cy="20" r="5.6" fill="var(--sm-accent, #3b82f6)" opacity="0.28" />
      <circle cx="9" cy="13" r="1.9" fill="#93c5fd" />
      <circle cx="31" cy="13" r="1.9" fill="#93c5fd" />
      <circle cx="9" cy="27" r="1.9" fill="#93c5fd" />
      <circle cx="31" cy="27" r="1.9" fill="#93c5fd" />
      <circle cx="20" cy="5.5" r="1.7" fill="#60a5fa" />
      <circle cx="20" cy="34.5" r="1.7" fill="#60a5fa" />
    </svg>
  );
}
