export type ThemeMode = 'dark-dreamy' | 'calm-light';

export type UrgencyTier = 'completed' | 'onTrack' | 'attention' | 'critical';

export interface UrgencyColorTokens {
  fill: string;
  gradient: [string, string];
  glow: string;
  badgeBg: string;
  badgeBorder: string;
  text: string;
  label: string;
}

export interface ThemeTokens {
  mode: ThemeMode;
  name: string;
  subtitle: string;
  isDark: boolean;
  colors: {
    background: string;
    backgroundGradient: [string, string, string];
    surface: string;
    surfaceGlass: string;
    surfaceNested: string;
    surfaceElevated: string;
    border: string;
    borderSubtle: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    accentPrimary: string;
    accentSecondary: string;
    accentSoft: string;
    trackBg: string;
    thumbBg: string;
    sparkle: string;
  };
  elevation: {
    cardShadowColor: string;
    cardShadowOpacity: number;
    cardShadowRadius: number;
    cardShadowOffsetY: number;
    cardElevation: number;
  };
  typography: {
    displayFont: string;
    displayItalicFont: string;
    sansRegular: string;
    sansMedium: string;
    sansSemiBold: string;
    sansBold: string;
  };
  urgency: Record<UrgencyTier, UrgencyColorTokens>;
}

export const DARK_DREAMY_THEME: ThemeTokens = {
  mode: 'dark-dreamy',
  name: 'Starlight Study',
  subtitle: 'Midnight indigo & bioluminescent calm',
  isDark: true,
  colors: {
    background: '#0B0D1E',
    backgroundGradient: ['#0B0D1E', '#131632', '#1B183C'],
    surface: '#151833',
    surfaceGlass: 'rgba(26, 30, 62, 0.78)',
    surfaceNested: 'rgba(35, 40, 82, 0.65)',
    surfaceElevated: '#1F244B',
    border: 'rgba(196, 181, 253, 0.22)',
    borderSubtle: 'rgba(196, 181, 253, 0.10)',
    textPrimary: '#F5F3FF',
    textSecondary: '#C2BFE0',
    textMuted: '#8582A8',
    accentPrimary: '#A78BFA',
    accentSecondary: '#7DD3FC',
    accentSoft: 'rgba(167, 139, 250, 0.16)',
    trackBg: 'rgba(148, 163, 184, 0.18)',
    thumbBg: '#F5F3FF',
    sparkle: '#DDD6FE',
  },
  elevation: {
    cardShadowColor: '#7C3AED',
    cardShadowOpacity: 0.22,
    cardShadowRadius: 18,
    cardShadowOffsetY: 8,
    cardElevation: 6,
  },
  typography: {
    displayFont: 'Fraunces_600SemiBold',
    displayItalicFont: 'Fraunces_500Medium_Italic',
    sansRegular: 'PlusJakartaSans_400Regular',
    sansMedium: 'PlusJakartaSans_500Medium',
    sansSemiBold: 'PlusJakartaSans_600SemiBold',
    sansBold: 'PlusJakartaSans_700Bold',
  },
  urgency: {
    onTrack: {
      fill: '#5EEAD4',
      gradient: ['#34D399', '#5EEAD4'],
      glow: 'rgba(94, 234, 212, 0.36)',
      badgeBg: 'rgba(94, 234, 212, 0.14)',
      badgeBorder: 'rgba(94, 234, 212, 0.32)',
      text: '#99F6E4',
      label: 'On Track',
    },
    attention: {
      fill: '#FBBF24',
      gradient: ['#F59E0B', '#FCD34D'],
      glow: 'rgba(251, 191, 36, 0.34)',
      badgeBg: 'rgba(251, 191, 36, 0.14)',
      badgeBorder: 'rgba(251, 191, 36, 0.32)',
      text: '#FDE68A',
      label: 'Needs Attention',
    },
    critical: {
      fill: '#FB7185',
      gradient: ['#F43F5E', '#FDA4AF'],
      glow: 'rgba(251, 113, 133, 0.38)',
      badgeBg: 'rgba(251, 113, 133, 0.16)',
      badgeBorder: 'rgba(251, 113, 133, 0.36)',
      text: '#FECDD3',
      label: 'Due Soon',
    },
    completed: {
      fill: '#C4B5FD',
      gradient: ['#A78BFA', '#7DD3FC'],
      glow: 'rgba(196, 181, 253, 0.40)',
      badgeBg: 'rgba(196, 181, 253, 0.18)',
      badgeBorder: 'rgba(196, 181, 253, 0.36)',
      text: '#EDE9FE',
      label: 'Completed',
    },
  },
};

export const CALM_LIGHT_THEME: ThemeTokens = {
  mode: 'calm-light',
  name: 'Sunlit Meadow',
  subtitle: 'Warm parchment & botanical serenity',
  isDark: false,
  colors: {
    background: '#FAF7F2',
    backgroundGradient: ['#FAF7F2', '#F5EFE4', '#EFE7D8'],
    surface: '#FFFDF9',
    surfaceGlass: 'rgba(255, 253, 249, 0.92)',
    surfaceNested: '#F5F0E6',
    surfaceElevated: '#FFFFFF',
    border: 'rgba(120, 108, 94, 0.16)',
    borderSubtle: 'rgba(120, 108, 94, 0.08)',
    textPrimary: '#2D2A32',
    textSecondary: '#615B68',
    textMuted: '#948C9B',
    accentPrimary: '#5E8C6A',
    accentSecondary: '#7E88C2',
    accentSoft: 'rgba(94, 140, 106, 0.12)',
    trackBg: 'rgba(120, 108, 94, 0.14)',
    thumbBg: '#FFFDF9',
    sparkle: '#D99B52',
  },
  elevation: {
    cardShadowColor: '#8B7965',
    cardShadowOpacity: 0.11,
    cardShadowRadius: 16,
    cardShadowOffsetY: 6,
    cardElevation: 3,
  },
  typography: {
    displayFont: 'Fraunces_600SemiBold',
    displayItalicFont: 'Fraunces_500Medium_Italic',
    sansRegular: 'PlusJakartaSans_400Regular',
    sansMedium: 'PlusJakartaSans_500Medium',
    sansSemiBold: 'PlusJakartaSans_600SemiBold',
    sansBold: 'PlusJakartaSans_700Bold',
  },
  urgency: {
    onTrack: {
      fill: '#5B9A78',
      gradient: ['#5B9A78', '#7EC49E'],
      glow: 'rgba(91, 154, 120, 0.24)',
      badgeBg: '#E3F2E9',
      badgeBorder: '#B9DFC7',
      text: '#286144',
      label: 'On Track',
    },
    attention: {
      fill: '#E5955D',
      gradient: ['#E5955D', '#F2B572'],
      glow: 'rgba(229, 149, 93, 0.25)',
      badgeBg: '#FCEEE2',
      badgeBorder: '#F3CCA9',
      text: '#9B4B19',
      label: 'Needs Attention',
    },
    critical: {
      fill: '#D65A6D',
      gradient: ['#D65A6D', '#EC8694'],
      glow: 'rgba(214, 90, 109, 0.25)',
      badgeBg: '#FBE5E8',
      badgeBorder: '#F0B6BF',
      text: '#982B3C',
      label: 'Due Soon',
    },
    completed: {
      fill: '#7E88C2',
      gradient: ['#7E88C2', '#5B9A78'],
      glow: 'rgba(126, 136, 194, 0.24)',
      badgeBg: '#ECEEF9',
      badgeBorder: '#C7CCE9',
      text: '#464D86',
      label: 'Completed',
    },
  },
};

export const THEMES: Record<ThemeMode, ThemeTokens> = {
  'dark-dreamy': DARK_DREAMY_THEME,
  'calm-light': CALM_LIGHT_THEME,
};
