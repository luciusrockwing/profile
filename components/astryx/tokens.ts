/**
 * Astryx Design System - Theme Tokens & Constants
 * iOS Weather (dark/night) frosted-glass aesthetic with cyan accent and semantic status tones
 */

export const ASTRYX_THEME = {
  colors: {
    bg: '#04070e',
    bgTop: '#0d172a',
    bgSubtle: '#080f1d',
    surface: 'rgba(11, 20, 38, 0.72)',
    surfaceElevated: 'rgba(15, 26, 48, 0.84)',
    border: 'rgba(255, 255, 255, 0.10)',
    borderSubtle: 'rgba(255, 255, 255, 0.06)',
    borderFocus: '#06b6d4',
    textPrimary: '#f8fafc',
    textSecondary: 'rgba(248, 250, 252, 0.78)',
    textMuted: 'rgba(248, 250, 252, 0.60)',
    accentCyan: '#06b6d4',
    accentCyanHover: '#22d3ee',
    accentEmerald: '#10b981',
    accentAmber: '#f59e0b',
    accentRose: '#f43f5e',
    accentPurple: '#a855f7',
  },
  radius: {
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
    xl: '1.25rem',
    full: '9999px',
  },
  typography: {
    sans: 'system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif',
    mono: 'var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, monospace',
  },
} as const;

export const FOCUS_RING =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080f1d]';
