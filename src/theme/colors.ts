export const colors = {
  // Backgrounds
  bg: '#18181B',
  bgCard: '#27272A',
  bgCardLight: '#3F3F46',
  bgCardMid: '#2D2D30',

  // Primary
  primary: '#60A5FA',
  primaryLight: '#93C5FD',
  primaryDark: '#3B82F6',
  primaryGlow: 'rgba(96,165,250,0.20)',

  // Risk levels
  riskLow: '#34D399',
  riskLowBg: 'rgba(52,211,153,0.15)',
  riskLowGlow: 'rgba(52,211,153,0.30)',

  riskMedium: '#FBBF24',
  riskMediumBg: 'rgba(251,191,36,0.15)',
  riskMediumGlow: 'rgba(251,191,36,0.30)',

  riskHigh: '#F87171',
  riskHighBg: 'rgba(248,113,113,0.15)',
  riskHighGlow: 'rgba(248,113,113,0.35)',

  // Text
  text: '#FAFAFA',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',

  // Borders
  border: '#3F3F46',
  borderLight: '#52525B',

  // Misc
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  info: '#60A5FA',

  // Overlay
  overlay: 'rgba(24,24,27,0.90)',
  overlayLight: 'rgba(39,39,42,0.75)',

  // Gauge track
  gaugeTrack: '#3F3F46',
};

export type RiskLevel = 'low' | 'medium' | 'high';

export const getRiskColor = (level: RiskLevel | string) => {
  switch (level) {
    case 'low': return colors.riskLow;
    case 'medium': return colors.riskMedium;
    case 'high': return colors.riskHigh;
    default: return colors.riskLow;
  }
};

export const getRiskBgColor = (level: RiskLevel | string) => {
  switch (level) {
    case 'low': return colors.riskLowBg;
    case 'medium': return colors.riskMediumBg;
    case 'high': return colors.riskHighBg;
    default: return colors.riskLowBg;
  }
};

export const getRiskLabel = (level: RiskLevel | string) => {
  switch (level) {
    case 'low': return 'Düşük Risk';
    case 'medium': return 'Orta Risk';
    case 'high': return 'Yüksek Risk';
    default: return 'Bilinmiyor';
  }
};

export const scoreToLevel = (score: number): RiskLevel => {
  if (score < 34) return 'low';
  if (score < 67) return 'medium';
  return 'high';
};
