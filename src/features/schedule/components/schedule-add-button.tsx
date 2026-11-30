import { Pressable, StyleSheet } from 'react-native';

import { AppIcon } from '@/shared/ui/app-icon';
import { onAccentColor, surfaceHairline } from '@/shared/ui/elevated-surface';
import { Spacing } from '@/shared/theme/theme';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useTheme } from '@/shared/hooks/use-theme';

type ScheduleAddButtonProps = {
  onPress: () => void;
  accessibilityLabel?: string;
};

export function ScheduleAddButton({
  onPress,
  accessibilityLabel = 'Добавить событие',
}: ScheduleAddButtonProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);

  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      hitSlop={8}
      style={({ pressed }) => [
        styles.root,
        { backgroundColor: theme.accent, borderColor: hairline },
        pressed && styles.pressed,
      ]}>
      <AppIcon ios="plus" android="add" color={onAccentColor(scheme)} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    width: 44,
    height: 44,
    borderRadius: Spacing.three + 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.82,
  },
});