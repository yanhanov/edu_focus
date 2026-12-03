import { Pressable, StyleSheet } from 'react-native';

import { AppIcon } from '@/shared/ui/app-icon';
import { ElevatedSurface, onAccentColor, surfaceHairline } from '@/shared/ui/elevated-surface';
import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';
import { Spacing } from '@/shared/theme/theme';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useTheme } from '@/shared/hooks/use-theme';

type HomeworkEmptyCardProps = {
  title: string;
  detail: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function HomeworkEmptyCard({
  title,
  detail,
  actionLabel,
  onAction,
}: HomeworkEmptyCardProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const onAccent = onAccentColor(scheme);

  return (
    <ElevatedSurface hairline={hairline} style={styles.card}>
      <ThemedView style={[styles.icon, { backgroundColor: theme.accentSoft }]}>
        <AppIcon ios="square.and.pencil" android="edit_note" color={theme.accent} size={28} />
      </ThemedView>
      <ThemedText style={styles.title}>{title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.detail}>
        {detail}
      </ThemedText>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: theme.accent },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold" style={{ color: onAccent }}>
            {actionLabel}
          </ThemedText>
          <AppIcon ios="arrow.right" android="arrow_forward" color={onAccent} size={16} />
        </Pressable>
      ) : null}
    </ElevatedSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    padding: Spacing.four,
    gap: Spacing.two,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  detail: {
    textAlign: 'center',
    maxWidth: 280,
  },
  action: {
    marginTop: Spacing.one,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  pressed: {
    opacity: 0.82,
  },
});
