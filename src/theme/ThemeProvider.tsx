/**
 * Theme context.
 *
 * Exposes our own tokens to the app and, separately, adapts them into the themes
 * React Native Paper and React Navigation expect, so the whole UI shifts together
 * when the mode changes.
 */

import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import {
  MD3DarkTheme,
  MD3LightTheme,
  type MD3Theme,
} from 'react-native-paper';
import {
  DarkTheme as NavDarkTheme,
  DefaultTheme as NavLightTheme,
  type Theme as NavigationTheme,
} from '@react-navigation/native';
import { darkPalette, lightPalette, type Palette } from '@/theme/colors';
import { MIN_TOUCH_TARGET, radius, spacing, typography } from '@/theme/tokens';
import { useSettingsStore } from '@/store/settingsStore';
import type { ThemeMode } from '@/types/models';

export interface AppTheme {
  mode: ThemeMode;
  isDark: boolean;
  colors: Palette;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  minTouchTarget: number;
}

const ThemeContext = createContext<AppTheme | null>(null);

export function useTheme(): AppTheme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside AppThemeProvider');
  return theme;
}

/** Build the Paper theme from our palette so Paper's dialogs and menus match the app. */
function buildPaperTheme(colors: Palette, isDark: boolean): MD3Theme {
  const base = isDark ? MD3DarkTheme : MD3LightTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      onPrimary: colors.onPrimary,
      primaryContainer: colors.primarySoft,
      secondary: colors.accent,
      background: colors.background,
      surface: colors.surface,
      surfaceVariant: colors.surfaceAlt,
      onSurface: colors.text,
      onSurfaceVariant: colors.textMuted,
      outline: colors.border,
      error: colors.danger,
    },
  };
}

function buildNavigationTheme(colors: Palette, isDark: boolean): NavigationTheme {
  const base = isDark ? NavDarkTheme : NavLightTheme;
  return {
    ...base,
    dark: isDark,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.accent,
    },
  };
}

export interface ThemeBundle {
  app: AppTheme;
  paper: MD3Theme;
  navigation: NavigationTheme;
}

export function useThemeBundle(): ThemeBundle {
  const systemScheme = useColorScheme();
  const mode = useSettingsStore((state) => state.themeMode);

  return useMemo(() => {
    const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark';
    const colors = isDark ? darkPalette : lightPalette;
    const app: AppTheme = {
      mode,
      isDark,
      colors,
      spacing,
      radius,
      typography,
      minTouchTarget: MIN_TOUCH_TARGET,
    };
    return {
      app,
      paper: buildPaperTheme(colors, isDark),
      navigation: buildNavigationTheme(colors, isDark),
    };
  }, [mode, systemScheme]);
}

export function AppThemeProvider({
  theme,
  children,
}: {
  theme: AppTheme;
  children: React.ReactNode;
}) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}
