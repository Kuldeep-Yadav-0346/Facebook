export const THEME_PRESETS = [
  {
    id: 'cosmic-blue',
    name: 'Cosmic Blue',
    subtitle: '#2563eb · #3b82f6',
    swatch: '#3b82f6',
    accent: '#3b82f6',
    accentHover: '#2563eb',
    accentSoft: 'rgba(59, 130, 246, 0.18)',
    accentBorder: 'rgba(59, 130, 246, 0.5)',
    accentGlow: 'rgba(59, 130, 246, 0.48)',
    backdropA: 'rgba(37, 99, 235, 0.36)',
    backdropB: 'rgba(56, 189, 248, 0.25)',
    rgb: '59, 130, 246',
  },
  {
    id: 'emerald-pulse',
    name: 'Emerald Pulse',
    subtitle: '#10b981',
    swatch: '#10b981',
    accent: '#10b981',
    accentHover: '#059669',
    accentSoft: 'rgba(16, 185, 129, 0.18)',
    accentBorder: 'rgba(16, 185, 129, 0.5)',
    accentGlow: 'rgba(16, 185, 129, 0.48)',
    backdropA: 'rgba(16, 185, 129, 0.32)',
    backdropB: 'rgba(52, 211, 153, 0.22)',
    rgb: '16, 185, 129',
  },
  {
    id: 'sunset-amber',
    name: 'Sunset Amber',
    subtitle: '#f59e0b',
    swatch: '#f59e0b',
    accent: '#f59e0b',
    accentHover: '#d97706',
    accentSoft: 'rgba(245, 158, 11, 0.18)',
    accentBorder: 'rgba(245, 158, 11, 0.5)',
    accentGlow: 'rgba(245, 158, 11, 0.46)',
    backdropA: 'rgba(245, 158, 11, 0.28)',
    backdropB: 'rgba(251, 191, 36, 0.2)',
    rgb: '245, 158, 11',
  },
  {
    id: 'royal-violet',
    name: 'Royal Violet',
    subtitle: '#8b5cf6',
    swatch: '#8b5cf6',
    accent: '#8b5cf6',
    accentHover: '#7c3aed',
    accentSoft: 'rgba(139, 92, 246, 0.18)',
    accentBorder: 'rgba(139, 92, 246, 0.52)',
    accentGlow: 'rgba(139, 92, 246, 0.48)',
    backdropA: 'rgba(139, 92, 246, 0.34)',
    backdropB: 'rgba(167, 139, 250, 0.22)',
    rgb: '139, 92, 246',
  },
  {
    id: 'crimson-neon',
    name: 'Crimson Neon',
    subtitle: '#ef4444',
    swatch: '#ef4444',
    accent: '#ef4444',
    accentHover: '#dc2626',
    accentSoft: 'rgba(239, 68, 68, 0.18)',
    accentBorder: 'rgba(239, 68, 68, 0.52)',
    accentGlow: 'rgba(239, 68, 68, 0.48)',
    backdropA: 'rgba(239, 68, 68, 0.3)',
    backdropB: 'rgba(248, 113, 113, 0.2)',
    rgb: '239, 68, 68',
  },
  {
    id: 'minimal-dark',
    name: 'Minimal Dark',
    subtitle: '#1e293b',
    swatch: '#1e293b',
    accent: '#64748b',
    accentHover: '#475569',
    accentSoft: 'rgba(100, 116, 139, 0.22)',
    accentBorder: 'rgba(148, 163, 184, 0.42)',
    accentGlow: 'rgba(148, 163, 184, 0.35)',
    backdropA: 'rgba(51, 65, 85, 0.34)',
    backdropB: 'rgba(30, 41, 59, 0.28)',
    rgb: '100, 116, 139',
  },
];

export const BLINK_COLORS = [
  { id: 'blue', label: 'Blink Blue', color: '#3b82f6', rgb: '59, 130, 246' },
  { id: 'amber', label: 'Amber', color: '#f59e0b', rgb: '245, 158, 11' },
  { id: 'green', label: 'Green', color: '#10b981', rgb: '16, 185, 129' },
];

export const getThemeById = (id) =>
  THEME_PRESETS.find((t) => t.id === id) || THEME_PRESETS[0];

export const getBlinkColorById = (id) =>
  BLINK_COLORS.find((b) => b.id === id) || BLINK_COLORS[0];

export const readStoredThemeConfig = () => {
  try {
    const raw = window.localStorage?.getItem('sm_theme_config');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        themeId: getThemeById(parsed?.themeId).id,
        blinkColorId: getBlinkColorById(parsed?.blinkColorId).id,
      };
    }
  } catch {
    // Ignore storage access errors
  }
  return { themeId: 'cosmic-blue', blinkColorId: 'blue' };
};

export const applyThemeToDocument = (themeId, blinkColorId) => {
  if (typeof document === 'undefined') return;
  const theme = getThemeById(themeId);
  const blink = getBlinkColorById(blinkColorId);
  const root = document.documentElement;

  root.style.setProperty('--sm-accent', theme.accent);
  root.style.setProperty('--sm-accent-hover', theme.accentHover);
  root.style.setProperty('--sm-accent-soft', theme.accentSoft);
  root.style.setProperty('--sm-accent-border', theme.accentBorder);
  root.style.setProperty('--sm-accent-glow', theme.accentGlow);
  root.style.setProperty('--sm-accent-rgb', theme.rgb);
  root.style.setProperty('--sm-backdrop-glow-a', theme.backdropA);
  root.style.setProperty('--sm-backdrop-glow-b', theme.backdropB);
  root.style.setProperty('--sm-blink-color', blink.color);
  root.style.setProperty('--sm-blink-rgb', blink.rgb);

  try {
    window.localStorage?.setItem(
      'sm_theme_config',
      JSON.stringify({ themeId: theme.id, blinkColorId: blink.id })
    );
  } catch {
    // Ignore storage access errors
  }
};
