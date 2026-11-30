import { Pressable, StyleSheet, View } from 'react-native';

import { LessonTypeBadge } from '@/features/schedule/components/lesson-type-badge';
import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';
import { AppIcon } from '@/shared/ui/app-icon';
import { cardShadow, onAccentColor, surfaceHairline } from '@/shared/ui/elevated-surface';
import { Spacing } from '@/shared/theme/theme';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useTheme } from '@/shared/hooks/use-theme';
import type { Lesson } from '@/features/schedule/data/schedule-11701126';
import { formatPlace } from '@/features/schedule/lib/schedule';

export type HomeworkBadge = {
  text: string;
  photoCount: number;
  linkCount: number;
  hasContent: boolean;
};

type LessonCardProps = {
  lesson: Lesson;
  isCurrent?: boolean;
  isPast?: boolean;
  homework?: HomeworkBadge;
  showChevron?: boolean;
  onPress?: () => void;
};

export function LessonCard({
  lesson,
  isCurrent = false,
  isPast = false,
  homework,
  showChevron = true,
  onPress,
}: LessonCardProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const onAccent = onAccentColor(scheme);
  const details = [
    homework?.text ? homework.text : null,
    homework && homework.photoCount > 0 ? `фото: ${homework.photoCount}` : null,
    homework && homework.linkCount > 0 ? `ссылки: ${homework.linkCount}` : null,
  ].filter(Boolean);

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.pressed]}>
      <ThemedView
        type="backgroundElement"
        style={[
          styles.card,
          cardShadow(scheme, isCurrent),
          { borderColor: hairline },
          isCurrent && {
            backgroundColor: theme.accentSoft,
            borderColor: theme.accent,
          },
          isPast && !isCurrent && styles.cardPast,
        ]}>
        <ThemedView style={[styles.timeCol, { backgroundColor: 'transparent' }]}>
          <ThemedText
            type="smallBold"
            themeColor={isPast && !isCurrent ? 'textSecondary' : undefined}
            style={[isCurrent ? { color: theme.accent } : undefined, styles.timeText]}>
            {lesson.start}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.timeText}>
            {lesson.end}
          </ThemedText>
        </ThemedView>

        <ThemedView style={[styles.body, { backgroundColor: 'transparent' }]}>
          <ThemedView style={[styles.titleRow, { backgroundColor: 'transparent' }]}>
            <ThemedText
              type="smallBold"
              style={[
                styles.subject,
                isCurrent ? { color: theme.accent } : undefined,
                isPast && !isCurrent ? { color: theme.textSecondary } : undefined,
              ]}
              numberOfLines={2}>
              {lesson.subject}
            </ThemedText>
            <LessonTypeBadge type={lesson.type} highlighted={isCurrent} />
          </ThemedView>
          {isCurrent ? (
            <ThemedView style={[styles.liveStrip, { backgroundColor: theme.accent }]}>
              <View style={[styles.liveDot, { backgroundColor: onAccent }]} />
              <ThemedText type="smallBold" style={{ color: onAccent, fontSize: 11 }}>
                Сейчас
              </ThemedText>
            </ThemedView>
          ) : null}
          {lesson.teacher ? (
            <ThemedText type="small" themeColor="textSecondary">
              {lesson.teacher}
            </ThemedText>
          ) : null}
          {formatPlace(lesson) || lesson.subgroup ? (
            <ThemedText type="small" themeColor="textSecondary">
              {formatPlace(lesson)}
              {lesson.subgroup ? `${formatPlace(lesson) ? ' · ' : ''}подгруппа ${lesson.subgroup}` : ''}
            </ThemedText>
          ) : null}
          {homework?.hasContent && details.length > 0 ? (
            <ThemedText type="small" style={{ color: theme.accent }} numberOfLines={2}>
              ДЗ · {details.join(' · ')}
            </ThemedText>
          ) : null}
        </ThemedView>

        {showChevron ? (
          <AppIcon ios="chevron.right" android="chevron_right" color={theme.textSecondary} size={16} />
        ) : null}
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.82,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three + 4,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardPast: {
    opacity: 0.78,
  },
  timeCol: {
    minWidth: 52,
    gap: 2,
    paddingTop: 2,
  },
  timeText: {
    fontVariant: ['tabular-nums'],
  },
  body: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  subject: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    lineHeight: 20,
  },
  liveStrip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half + 2,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});