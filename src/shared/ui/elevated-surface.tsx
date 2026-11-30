import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { ThemedView } from '@/shared/ui/themed-view';
import { Spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/hooks/use-theme';

export function surfaceHairline(scheme: 'light' | 'dark'): string {
  return scheme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
}

export function onAccentColor(scheme: 'light' | 'dark'): string {
  return scheme === 'dark' ? '#0D0D0D' : '#FFFFFF';
}

export function cardShadow(scheme: 'light' | 'dark', emphasized = false): ViewStyle | undefined {
  const opacity = scheme === 'dark' ? 0.35 : emphasized ? 0.12 : 0.08;
  return Platform.select({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: emphasized ? 12 : 6 },
      shadowOpacity: opacity,
      shadowRadius: emphasized ? 24 : 16,
    },
    android: { elevation: emphasized ? 6 : 2 },
    default: {},
  });
}

type ElevatedSurfaceProps = {
  children: ReactNode;
  style?: object;
  tintColor?: string;
  hairline: string;
};

export function ElevatedSurface({ children, style, tintColor, hairline }: ElevatedSurfaceProps) {
  const theme = useTheme();
  const useGlass = isLiquidGlassAvailable();

  if (useGlass) {
    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor={tintColor}
        style={[styles.surface, { borderColor: hairline }, style]}>
        {children}
      </GlassView>
    );
  }

  return (
    <ThemedView
      type="backgroundElement"
      style={[styles.surface, { borderColor: hairline, backgroundColor: theme.backgroundElement }, style]}>
      {children}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderRadius: Spacing.four,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});