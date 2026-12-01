import { useEffect, useRef, type ElementRef } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { LessonCard } from '@/features/schedule/components/lesson-card';
import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';
import { ElevatedSurface, surfaceHairline } from '@/shared/ui/elevated-surface';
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
  getLessonsForDate,
  getPublicHolidayOnDate,
  minutesFromMidnight,
  toIsoDate,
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
  focusLessonId?: string;
  onFocusScrollDone?: () => void;
  onOpenHomework: (lessonId: string, date: string) => void;
};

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
  focusLessonId,
  onFocusScrollDone,
  onOpenHomework,
}: ScheduleDayPanelProps) {
  const scrollRef = useRef<ElementRef<typeof ScrollView>>(null);
  const timelineTopRef = useRef(0);
  const lessonOffsets = useRef<Record<string, number>>({});
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const selectedDate = dateForWeekday(now, day);
  const lessons = getLessonsForDate(selectedDate, group.lessons, subgroup);
  const holiday = getPublicHolidayOnDate(selectedDate);
  const dateIso = toIsoDate(selectedDate);
  const isToday =
    selectedDate.getFullYear() === now.getFullYear() &&
    selectedDate.getMonth() === now.getMonth() &&
    selectedDate.getDate() === now.getDate();
  const nowMinutes = isToday ? currentMinutes(now) : null;

  useEffect(() => {
    if (!focusLessonId) {
      return;
    }
    const y = lessonOffsets.current[focusLessonId];
    if (y == null) {
      return;
    }
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - Spacing.three), animated: true });
      onFocusScrollDone?.();
    }, 280);
    return () => clearTimeout(timer);
  }, [focusLessonId, lessons.length, onFocusScrollDone]);

  const onLessonLayout = (lessonId: string, event: LayoutChangeEvent) => {
    lessonOffsets.current[lessonId] =
      Spacing.one + timelineTopRef.current + event.nativeEvent.layout.y;
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={{ width: pageWidth }}
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: bottomInset + BottomTabInset + Spacing.four },
      ]}>
      <ThemedView style={[styles.inner, { maxWidth: MaxContentWidth }]}>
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
          <ThemedView
            style={styles.timeline}
            onLayout={(event) => {
              timelineTopRef.current = event.nativeEvent.layout.y;
            }}>
            {lessons.map((lesson, index) => {
              const entry = homeworkMap[homeworkKey(dateIso, lesson.id)];
              const summary = homeworkSummary(entry);
              const showHomework = entry && !isHomeworkContentEmpty(entry);
              const isCurrent = isToday && lesson.id === currentLessonId;
              const isPast =
                nowMinutes !== null && minutesFromMidnight(lesson.end) <= nowMinutes && !isCurrent;

              return (
                <ThemedView
                  key={lesson.id}
                  style={styles.timelineRow}
                  onLayout={(event) => onLessonLayout(lesson.id, event)}>
                  <ThemedView style={styles.timelineRail}>
                    <ThemedView
                      style={[
                        styles.timelineDot,
                        { borderColor: hairline, backgroundColor: theme.background },
                        isCurrent && { backgroundColor: theme.accent, borderColor: theme.accent },
                        isPast && !isCurrent && { opacity: 0.45 },
                      ]}
                    />
                    <View
                      style={[
                        styles.timelineLine,
                        { backgroundColor: theme.backgroundSelected },
                        index === lessons.length - 1 && styles.timelineLineLast,
                      ]}
                    />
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
    paddingTop: Spacing.one,
  },
  inner: {
    width: '100%',
    paddingHorizontal: Spacing.four,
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
    alignItems: 'stretch',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  timelineRail: {
    width: 20,
    alignItems: 'center',
    alignSelf: 'stretch',
    backgroundColor: 'transparent',
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    marginTop: Spacing.three + 6,
    zIndex: 1,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    borderRadius: 1,
    marginTop: Spacing.one,
    marginBottom: -Spacing.two,
    minHeight: Spacing.two,
    alignSelf: 'center',
  },
  timelineLineLast: {
    marginBottom: 0,
  },
  timelineCard: {
    flex: 1,
    minWidth: 0,
  },
});