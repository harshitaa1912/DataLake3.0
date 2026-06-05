/**
 * DataLake 3.0 – Design System
 * Industrial-tech dark theme. Deep navy base, cyan accent, warning amber.
 */

export const Colors = {
  // Base
  bg: '#050E1A',
  bgCard: '#0A1628',
  bgElevated: '#0F1E35',
  bgOverlay: 'rgba(5,14,26,0.92)',

  // Brand
  cyan: '#00D4FF',
  cyanDim: '#0090B3',
  cyanGlow: 'rgba(0,212,255,0.18)',
  cyanBorder: 'rgba(0,212,255,0.35)',

  // Status
  success: '#00E676',
  successGlow: 'rgba(0,230,118,0.2)',
  successBorder: 'rgba(0,230,118,0.4)',

  warning: '#FFB300',
  warningGlow: 'rgba(255,179,0,0.2)',

  error: '#FF3D5A',
  errorGlow: 'rgba(255,61,90,0.2)',
  errorBorder: 'rgba(255,61,90,0.4)',

  // Text
  textPrimary: '#E8F4FF',
  textSecondary: '#7A9BBE',
  textMuted: '#3D5A7A',
  textInverse: '#050E1A',

  // Borders & Dividers
  border: 'rgba(0,212,255,0.12)',
  borderMid: 'rgba(0,212,255,0.25)',
  divider: 'rgba(122,155,190,0.1)',

  // Scanner overlays
  scanLine: 'rgba(0,212,255,0.6)',
  scanZone: 'rgba(0,212,255,0.04)',
  faceOval: 'rgba(0,212,255,0.9)',
};

export const Typography = {
  fontDisplay: 'Courier', // monospace for that field-tech feel
  fontBody: 'System',

  // Sizes
  size: {
    xs: 10,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    hero: 36,
  },

  weight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    black: '900' as const,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 6,
  md: 12,
  lg: 20,
  xl: 32,
  full: 999,
};

export const Shadow = {
  cyan: {
    shadowColor: Colors.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  success: {
    shadowColor: Colors.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  error: {
    shadowColor: Colors.error,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
};
