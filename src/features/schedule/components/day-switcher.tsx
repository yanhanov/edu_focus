import { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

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

const SEGMENT_SPRING = { damping: 22, stiffness: 320, mass: 0.8 };
const TRACK_INSET = 4;

export function DaySwitcher({ selected, today, onSelect }: DaySwitcherProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const selectedLabelColor = onAccentColor(scheme);
  const [trackReady, setTrackReady] = useState(false);
  const selectedIndex = STUDY_WEEKDAYS.indexOf(selected);
  const segmentProgress = useSharedValue(Math.max(0, selectedIndex));
  const segmentWidth = useSharedValue(0);

  useEffect(() => {
    if (selectedIndex >= 0) {
      segmentProgress.value = withSpring(selectedIndex, SEGMENT_SPRING);
    }
  }, [selectedIndex, segmentProgress]);

  const onTrackLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    const segment = (width - TRACK_INSET * 2) / STUDY_WEEKDAYS.length;
    segmentWidth.value = Math.max(segment, 0);
    setTrackReady(segment > 0);
  };

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: segmentProgress.value * segmentWidth.value }],
    width: segmentWidth.value,
    opacity: segmentWidth.value > 0 ? 1 : 0,
  }));

  return (
    <ThemedView style={styles.outer}>
      <ThemedView
        onLayout={onTrackLayout}
        style={[styles.track, { backgroundColor: theme.backgroundElement, borderColor: hairline }]}>
        {trackReady ? (
          <Animated.View
            style={[
              styles.indicator,
              { backgroundColor: theme.accent },
              indicatorStyle,
            ]}
          />
        ) : null}
        <View style={styles.segments}>
          {STUDY_WEEKDAYS.map((day) => {
            const isSelected = day === selected;
            const isToday = day === today;
            const labelColor = isSelected
              ? selectedLabelColor
              : isToday
                ? theme.accent
                : theme.textSecondary;
            return (
              <Pressable
                key={day}
                onPress={() => onSelect(day)}
                accessibilityRole="tab"
                accessibilityState={isSelected ? { selected: true } : {}}
                accessibilityLabel={
                  isToday ? `${WEEKDAY_SHORT[day]}, сегодня` : WEEKDAY_SHORT[day]
                }
                style={({ pressed }) => [styles.segment, pressed && styles.pressed]}>
                <ThemedText
                  type="smallBold"
                  style={{
                    fontSize: 13,
                    letterSpacing: -0.2,
                    color: labelColor,
                  }}>
                  {WEEKDAY_SHORT[day]}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.half,
  },
  track: {
    borderRadius: Spacing.three + 4,
    borderWidth: StyleSheet.hairlineWidth,
    padding: TRACK_INSET,
    overflow: 'hidden',
  },
  indicator: {
    position: 'absolute',
    top: TRACK_INSET,
    bottom: TRACK_INSET,
    left: TRACK_INSET,
    borderRadius: Spacing.three,
  },
  segments: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two + 2,
    minHeight: 40,
  },
  pressed: {
    opacity: 0.75,
  },
});