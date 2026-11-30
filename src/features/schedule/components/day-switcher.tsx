import { useEffect, useRef, type ElementRef } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';
import { onAccentColor, surfaceHairline } from '@/shared/ui/elevated-surface';
import { Spacing } from '@/shared/theme/theme';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useTheme } from '@/shared/hooks/use-theme';
import { STUDY_WEEKDAYS, WEEKDAY_SHORT, type Weekday } from '@/features/schedule/lib/schedule';

type DaySwitcherProps = {
  selected: Exclude<Weekday, 7>;
  today: Weekday;
  onSelect: (day: Exclude<Weekday, 7>) => void;
};

const CHIP_SLOT = 52 + Spacing.three * 2 + Spacing.two;

export function DaySwitcher({ selected, today, onSelect }: DaySwitcherProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const selectedLabelColor = onAccentColor(scheme);
  const scrollRef = useRef<ElementRef<typeof ScrollView>>(null);

  useEffect(() => {
    const index = STUDY_WEEKDAYS.indexOf(selected);
    if (index < 0) {
      return;
    }
    scrollRef.current?.scrollTo({
      x: Math.max(0, index * CHIP_SLOT - Spacing.four * 2),
      animated: true,
    });
  }, [selected]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}>
      {STUDY_WEEKDAYS.map((day) => {
        const isSelected = day === selected;
        const isToday = day === today;
        return (
          <Pressable
            key={day}
            onPress={() => onSelect(day)}
            style={({ pressed }) => pressed && styles.pressed}>
            <ThemedView
              style={[
                styles.chip,
                { borderColor: hairline, backgroundColor: theme.backgroundElement },
                isSelected && { backgroundColor: theme.accent, borderColor: theme.accent },
                isToday && !isSelected && { borderColor: theme.accent },
              ]}>
              <ThemedText
                type="smallBold"
                style={{
                  color: isSelected ? selectedLabelColor : undefined,
                  fontSize: 15,
                  letterSpacing: -0.2,
                }}>
                {WEEKDAY_SHORT[day]}
              </ThemedText>
              {isToday ? (
                <ThemedView
                  style={[
                    styles.todayDot,
                    {
                      backgroundColor: isSelected ? selectedLabelColor : theme.accent,
                    },
                  ]}
                />
              ) : (
                <ThemedView style={styles.todayDotPlaceholder} />
              )}
            </ThemedView>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.half,
  },
  chip: {
    minWidth: 52,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.four,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: Spacing.half + 2,
  },
  todayDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  todayDotPlaceholder: {
    width: 5,
    height: 5,
  },
  pressed: {
    opacity: 0.82,
  },
});