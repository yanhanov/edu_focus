import { ScrollView, StyleSheet, View } from 'react-native';

import { LessonCard } from '@/features/schedule/components/lesson-card';
import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';
import { ElevatedSurface, onAccentColor, surfaceHairline } from '@/shared/ui/elevated-surface';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/shared/theme/theme';
import type { Group } from '@/features/schedule/data/groups';
import { homeworkSummary } from '@/features/homework/hooks/use-homework';
import type { HomeworkMap } from '@/features/homework/lib/homework';
import { homeworkKey, isHomeworkContentEmpty } from '@/features/homework/lib/homework';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useTheme } from '@/shared/hooks/use-theme';
import {
  currentMinutes,
  dateForWeekday,
  formatDate,
  getLessonsForDate,
  getPublicHolidayOnDate,
  minutesFromMidnight,
  toIsoDate,
  WEEKDAY_LABELS,
  type Weekday,
} from '@/features/schedule/lib/schedule';

type ScheduleDayPanelProps = {
  day: Exclude<Weekday, 7>;
  now: Date;
  todayWeekday: Weekday;
  group: Group;
  subgroup: 1 | 2 | null;
  homeworkMap: HomeworkMap;
  pageWidth: number;
  bottomInset: number;
  currentLessonId?: string;
  onOpenHomework: (lessonId: string, date: string) => void;
};

function pairsLabel(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return 'пара';
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return 'пары';
  }
  return 'пар';
}

export function ScheduleDayPanel({
  day,
  now,
  todayWeekday,
  group,
  subgroup,
  homeworkMap,
  pageWidth,
  bottomInset,
  currentLessonId,
  onOpenHomework,
}: ScheduleDayPanelProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const onAccent = onAccentColor(scheme);
  const selectedDate = dateForWeekday(now, day);
  const lessons = getLessonsForDate(selectedDate, group.lessons, subgroup);
  const holiday = getPublicHolidayOnDate(selectedDate);
  const dateIso = toIsoDate(selectedDate);
  const isToday =
    selectedDate.getFullYear() === now.getFullYear() &&
    selectedDate.getMonth() === now.getMonth() &&
    selectedDate.getDate() === now.getDate();
  const nowMinutes = isToday ? currentMinutes(now) : null;

  return (
    <ScrollView
      style={{ width: pageWidth }}
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: bottomInset + BottomTabInset + Spacing.four },
      ]}>
      <ThemedView style={[styles.inner, { maxWidth: MaxContentWidth }]}>
        <ThemedView style={styles.dayHeader}>
          <ThemedView style={styles.dayHeaderCopy}>
            <ThemedText style={styles.dayTitle}>{WEEKDAY_LABELS[day]}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {formatDate(selectedDate)}
              {lessons.length > 0 ? ` · ${lessons.length} ${pairsLabel(lessons.length)}` : ''}
            </ThemedText>
          </ThemedView>
          {isToday ? (
            <ThemedView style={[styles.todayPill, { backgroundColor: theme.accent }]}>
              <ThemedText type="smallBold" style={{ color: onAccent, fontSize: 12 }}>
                Сегодня
              </ThemedText>
            </ThemedView>
          ) : null}
        </ThemedView>

        {lessons.length === 0 ? (
          <ElevatedSurface style={styles.empty} hairline={hairline}>
            <ThemedText type="smallBold">
              {holiday ? 'Государственный праздник' : 'Пар нет'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {group.lessons.length === 0
                ? 'Расписание этой группы пока не добавлено'
                : holiday
                  ? holiday.localName
                  : todayWeekday === 7 && isToday
                    ? 'Воскресенье — выходной день'
                    : 'В этот день занятий нет'}
            </ThemedText>
          </ElevatedSurface>
        ) : (
          <ThemedView style={styles.timeline}>
            {lessons.map((lesson, index) => {
              const entry = homeworkMap[homeworkKey(dateIso, lesson.id)];
              const summary = homeworkSummary(entry);
              const showHomework = entry && !isHomeworkContentEmpty(entry);
              const isCurrent = isToday && lesson.id === currentLessonId;
              const isPast =
                nowMinutes !== null && minutesFromMidnight(lesson.end) <= nowMinutes && !isCurrent;

              return (
                <ThemedView key={lesson.id} style={styles.timelineRow}>
                  <ThemedView style={styles.timelineRail}>
                    <ThemedView
                      style={[
                        styles.timelineDot,
                        { borderColor: hairline, backgroundColor: theme.background },
                        isCurrent && { backgroundColor: theme.accent, borderColor: theme.accent },
                        isPast && !isCurrent && { opacity: 0.45 },
                      ]}
                    />
                    {index < lessons.length - 1 ? (
                      <View style={[styles.timelineLine, { backgroundColor: theme.backgroundSelected }]} />
                    ) : null}
                  </ThemedView>
                  <ThemedView style={styles.timelineCard}>
                    <LessonCard
                      lesson={lesson}
                      isCurrent={isCurrent}
                      isPast={isPast}
                      homework={showHomework ? summary : undefined}
                      showChevron={false}
                      onPress={() => onOpenHomework(lesson.id, dateIso)}
                    />
                  </ThemedView>
                </ThemedView>
              );
            })}
          </ThemedView>
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: Spacing.three,
  },
  inner: {
    width: '100%',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  dayHeaderCopy: {
    flex: 1,
    gap: Spacing.half,
    backgroundColor: 'transparent',
  },
  dayTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  todayPill: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: Spacing.half + 4,
    borderRadius: 999,
  },
  empty: {
    padding: Spacing.four,
    gap: Spacing.one,
  },
  timeline: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  timelineRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  timelineRail: {
    width: 20,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    marginTop: Spacing.three + 6,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    borderRadius: 1,
    marginTop: Spacing.one,
    marginBottom: -Spacing.two,
    minHeight: 20,
  },
  timelineCard: {
    flex: 1,
    minWidth: 0,
  },
});