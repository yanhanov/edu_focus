import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { ThemedView } from '@/shared/ui/themed-view';
import { Spacing } from '@/shared/theme/theme';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useTheme } from '@/shared/hooks/use-theme';

export function surfaceHairline(scheme: 'light' | 'dark'): string {
  if (scheme === 'dark') {
    return 'rgba(255,255,255,0.12)';
  }
  return Platform.OS === 'android' ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.08)';
}

export function onAccentColor(scheme: 'light' | 'dark'): string {
  return scheme === 'dark' ? '#0D0D0D' : '#FFFFFF';
}

const SHADOW_STYLE_KEYS = [
  'shadowColor',
  'shadowOffset',
  'shadowOpacity',
  'shadowRadius',
  'elevation',
] as const satisfies readonly (keyof ViewStyle)[];

export function cardShadow(scheme: 'light' | 'dark', emphasized = false): ViewStyle | undefined {
  const dark = scheme === 'dark';
  return Platform.select({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: emphasized ? 12 : 6 },
      shadowOpacity: dark ? 0.35 : emphasized ? 0.12 : 0.08,
      shadowRadius: emphasized ? 24 : 16,
    },
    android: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: emphasized ? 6 : 2 },
      shadowOpacity: dark ? 0.5 : emphasized ? 0.16 : 0.1,
      shadowRadius: emphasized ? 16 : 10,
      elevation: emphasized ? 8 : 4,
    },
    default: {},
  });
}

function withoutShadowStyles(style: StyleProp<ViewStyle> | undefined): StyleProp<ViewStyle> | undefined {
  if (!style) {
    return style;
  }
  const flat = StyleSheet.flatten(style);
  if (!flat) {
    return style;
  }
  const next: ViewStyle = { ...flat };
  for (const key of SHADOW_STYLE_KEYS) {
    delete next[key];
  }
  return next;
}

type ElevatedSurfaceProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tintColor?: string;
  hairline: string;
  /** iOS/Android drop shadow; on Liquid Glass, applied to a solid wrapper — not GlassView */
  shadow?: boolean | 'emphasized';
};

export function ElevatedSurface({
  children,
  style,
  tintColor,
  hairline,
  shadow = false,
}: ElevatedSurfaceProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const useGlass = isLiquidGlassAvailable();
  const emphasized = shadow === 'emphasized';
  const fill = tintColor ?? theme.surface;
  const lift = shadow || Platform.OS === 'android' ? cardShadow(scheme, emphasized) : undefined;
  const surfaceStyles = [styles.surface, { borderColor: hairline }, withoutShadowStyles(style)];

  if (useGlass) {
    if (lift) {
      return (
        <ThemedView
          type="surface"
          style={[
            styles.surface,
            lift,
            {
              borderColor: hairline,
              backgroundColor: tintColor ?? theme.backgroundElement,
            },
            withoutShadowStyles(style),
          ]}>
          {children}
        </ThemedView>
      );
    }

    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor={tintColor}
        style={[
          ...surfaceStyles,
          { backgroundColor: tintColor ?? theme.backgroundElement },
        ]}>
        {children}
      </GlassView>
    );
  }

  return (
    <ThemedView
      type="surface"
      style={[
        styles.surface,
        lift,
        { borderColor: hairline, backgroundColor: fill },
        withoutShadowStyles(style),
      ]}>
      {children}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderRadius: Spacing.four,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: Platform.OS === 'android' ? 'visible' : 'hidden',
  },
});