import React, { createContext, useContext, useMemo } from 'react';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { View } from 'react-native';
import { THEMES, ThemeMode, ThemeTokens } from './tokens';
import { useStudyStore } from '../store/useStudyStore';

interface ThemeContextValue {
  theme: ThemeTokens;
  mode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const mode = useStudyStore((s) => s.themeMode);
  const setThemeMode = useStudyStore((s) => s.setThemeMode);
  const toggleTheme = useStudyStore((s) => s.toggleTheme);

  const theme = THEMES[mode];

  // Exposes CSS custom properties so NativeWind classes (e.g. bg-surface) update instantaneously.
  const nativeWindVars = useMemo(
    () =>
      vars({
        '--color-bg': theme.colors.background,
        '--color-surface': theme.colors.surface,
        '--color-surface-nested': theme.colors.surfaceNested,
        '--color-border': theme.colors.border,
        '--color-text-primary': theme.colors.textPrimary,
        '--color-text-secondary': theme.colors.textSecondary,
        '--color-accent': theme.colors.accentPrimary,
      }),
    [theme]
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      mode,
      setThemeMode,
      toggleTheme,
    }),
    [theme, mode, setThemeMode, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} animated />
      <View style={[{ flex: 1, backgroundColor: theme.colors.background }, nativeWindVars]}>
        {children}
      </View>
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside a ThemeProvider');
  }
  return ctx;
}
