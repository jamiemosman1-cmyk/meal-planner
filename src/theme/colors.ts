export const assignmentColours = {
  shared: '#8b5cf6',
  household: '#64748b',
} as const;

export const lightTheme = {
  mode: 'light' as const,
  bg: '#f8fafc',
  surface: '#ffffff',
  surfaceAlt: '#f1f5f9',
  border: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#64748b',
  primary: '#0ea5e9',
  danger: '#ef4444',
  success: '#22c55e',
};

export const darkTheme = {
  mode: 'dark' as const,
  bg: '#0b1120',
  surface: '#111827',
  surfaceAlt: '#1e293b',
  border: '#334155',
  text: '#f1f5f9',
  textMuted: '#94a3b8',
  primary: '#38bdf8',
  danger: '#f87171',
  success: '#4ade80',
};

export type Theme = typeof lightTheme | typeof darkTheme;