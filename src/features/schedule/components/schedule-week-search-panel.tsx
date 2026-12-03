import { ScrollView, StyleSheet } from 'react-native';

import { LessonCard } from '@/features/schedule/components/lesson-card';
import { ElevatedSurface, surfaceHairline } from '@/shared/ui/elevated-surface';
import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/shared/theme/theme';
import { homeworkSummary } from '@/features/homework/hooks/use-homework';
import type { HomeworkMap } from '@/features/homework/lib/homework';
import { homeworkKey, isHomeworkContentEmpty } from '@/features/homework/lib/homework';
import type { Group } from '@/features/schedule/data/groups';
import { getMatchingLessonsForWeek } from '@/features/schedule/lib/week-search';
import { formatDate, WEEKDAY_LABELS, type Weekday } from '@/features/schedule/lib/schedule';

type ScheduleWeekSearchPanelProps = {
  now: Date;
  query: string;
  group: Group;
  subgroup: 1 | 2 | null;
  homeworkMap: HomeworkMap;
  bottomInset: number;
  todayWeekday: Weekday;
  currentLessonId?: string;
  onOpenLesson: (lessonId: string, date: string) => void;
};

export function ScheduleWeekSearchPanel({
  now,
  query,
  group,
  subgroup,
  homeworkMap,
  bottomInset,
  todayWeekday,
  currentLessonId,
  onOpenLesson,
}: ScheduleWeekSearchPanelProps) {
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const hits = getMatchingLessonsForWeek(now, group.lessons, subgroup, query);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: bottomInset + BottomTabInset + Spacing.three },
      ]}>
      <ThemedView style={[styles.inner, { maxWidth: MaxContentWidth }]}>
        <ThemedText style={styles.sectionTitle}>Поиск на неделе</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Понедельник — суббота
        </ThemedText>

        {hits.length === 0 ? (
          <ElevatedSurface style={styles.empty} hairline={hairline}>
            <ThemedText type="smallBold">Ничего не найдено</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Нет пар с таким предметом или преподавателем на этой неделе
            </ThemedText>
          </ElevatedSurface>
        ) : (
          hits.map((hit) => {
            const isToday = hit.date.getTime() === todayStart;
            return (
              <ThemedView key={hit.dateIso} style={styles.dayBlock}>
                <ThemedView style={styles.dayHeader}>
                  <ThemedView style={styles.dayHeaderCopy}>
                    <ThemedText style={styles.dayTitle}>{WEEKDAY_LABELS[hit.day]}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {formatDate(hit.date)}
                      {isToday ? ' · сегодня' : ''}
                    </ThemedText>
                  </ThemedView>
                </ThemedView>
                <ThemedView style={styles.list}>
                  {hit.lessons.map((lesson) => {
                    const entry = homeworkMap[homeworkKey(hit.dateIso, lesson.id)];
                    const summary = homeworkSummary(entry);
                    const showHomework = entry && !isHomeworkContentEmpty(entry);
                    return (
                      <LessonCard
                        key={`${hit.dateIso}:${lesson.id}`}
                        lesson={lesson}
                        isCurrent={isToday && todayWeekday !== 7 && lesson.id === currentLessonId}
                        homework={showHomework ? summary : undefined}
                        onPress={() => onOpenLesson(lesson.id, hit.dateIso)}
                      />
                    );
                  })}
                </ThemedView>
              </ThemedView>
            );
          })
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: Spacing.two + Spacing.one,
  },
  inner: {
    width: '100%',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  sectionTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  dayBlock: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: 'transparent',
  },
  dayHeaderCopy: {
    gap: 2,
    backgroundColor: 'transparent',
  },
  dayTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  list: {
    gap: Spacing.two,
  },
  empty: {
    padding: Spacing.four,
    gap: Spacing.one,
  },
});