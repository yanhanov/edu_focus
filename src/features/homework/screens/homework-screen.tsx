import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/shared/ui/app-icon';
import { ElevatedSurface, surfaceHairline } from '@/shared/ui/elevated-surface';
import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';
import {
  AnimatedSearchSlot,
  SubjectSearchBar,
  SubjectSearchToggle,
  useSubjectSearch,
} from '@/shared/ui/subject-search';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/shared/theme/theme';
import { useHomeworkMap } from '@/features/homework/hooks/use-homework';
import { HomeworkEmptyCard } from '@/features/homework/components/homework-empty-card';
import { HomeworkRow } from '@/features/homework/components/homework-row';
import { HomeworkWeekSearchSection } from '@/features/homework/components/homework-week-search-section';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useNow } from '@/shared/hooks/use-now';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { useTheme } from '@/shared/hooks/use-theme';
import { groupHomeworkBySubject, homeworkDateHeading } from '@/features/homework/lib/homework-subject';
import {
  homeworkCompletionStatus,
  homeworkKey,
  listHomeworkEntries,
} from '@/features/homework/lib/homework';
import {
  getMatchingLessonsForWeek,
  isIsoInStudyWeek,
} from '@/features/schedule/lib/week-search';
import {
  formatDate,
  getLessonById,
  getLessonsForDate,
  getWeekday,
  toIsoDate,
} from '@/features/schedule/lib/schedule';

export default function HomeworkListScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const insets = useSafeAreaInsets();
  const now = useNow();
  const { group, profile } = useProfile();
  const homeworkMap = useHomeworkMap();
  const search = useSubjectSearch();
  const todayIso = toIsoDate(now);
  const weekday = getWeekday(now);
  const weekSearchActive = search.query.trim().length > 0;
  const todayLessons = getLessonsForDate(now, group.lessons, profile.subgroup);

  const todayStats = useMemo(() => {
    let todo = 0;
    let done = 0;
    let tracked = 0;
    for (const lesson of todayLessons) {
      const status = homeworkCompletionStatus(homeworkMap[homeworkKey(todayIso, lesson.id)]);
      if (status === 'none') {
        continue;
      }
      tracked += 1;
      if (status === 'done') {
        done += 1;
      } else {
        todo += 1;
      }
    }
    return { todo, done, tracked, slots: todayLessons.length };
  }, [todayLessons, homeworkMap, todayIso]);

  const weekSearchHitCount = useMemo(() => {
    if (!weekSearchActive) {
      return 0;
    }
    return getMatchingLessonsForWeek(now, group.lessons, profile.subgroup, search.query).length;
  }, [weekSearchActive, now, group.lessons, profile.subgroup, search.query]);
  const saved = useMemo(
    () =>
      listHomeworkEntries(homeworkMap).filter((item) =>
        Boolean(getLessonById(item.lessonId, group.lessons)),
      ),
    [homeworkMap, group.lessons],
  );
  const savedForList = useMemo(
    () => (weekSearchActive ? saved.filter((item) => !isIsoInStudyWeek(item.date, now)) : saved),
    [weekSearchActive, saved, now],
  );

  const subjectGroups = useMemo(
    () =>
      groupHomeworkBySubject({
        todayIso,
        todayLessons,
        saved: savedForList,
        homeworkMap,
        resolveLesson: (lessonId) => getLessonById(lessonId, group.lessons),
        query: search.query,
        includeTodaySlots: !weekSearchActive,
      }),
    [
      todayIso,
      todayLessons,
      savedForList,
      homeworkMap,
      group.lessons,
      search.query,
      weekSearchActive,
    ],
  );

  const showEmptySearch =
    weekSearchActive && weekSearchHitCount === 0 && subjectGroups.length === 0;
  const showStats = !weekSearchActive && todayLessons.length > 0 && todayStats.tracked > 0;
  const showNoHomeworkToday =
    !weekSearchActive && todayLessons.length > 0 && todayStats.tracked === 0;
  const showRestDayEmpty = !showEmptySearch && !weekSearchActive && subjectGroups.length === 0;
  const showSubjectList = subjectGroups.length > 0 && !(showNoHomeworkToday && saved.length === 0);

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.four,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
          },
        ]}>
        <ThemedView style={styles.headerGroup}>
          <ThemedView style={styles.header}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.headerEyebrow}>
              ДОМАШКА
            </ThemedText>
            <ThemedView style={styles.titleRow}>
              <ThemedText style={styles.screenTitle}>Задания</ThemedText>
              <SubjectSearchToggle
                active={search.active}
                hairline={hairline}
                onPress={() => (search.open ? search.closeSearch() : search.openSearch())}
              />
            </ThemedView>
            <ThemedText type="small" themeColor="textSecondary">
              {formatDate(now)} · {group.id}
              {profile.subgroup ? ` · п/г ${profile.subgroup}` : ''}
            </ThemedText>
          </ThemedView>

          <AnimatedSearchSlot open={search.open}>
            <SubjectSearchBar
              query={search.query}
              onChangeQuery={search.setQuery}
              onClose={search.closeSearch}
              hairline={hairline}
              open={search.open}
            />
          </AnimatedSearchSlot>
        </ThemedView>

        {showNoHomeworkToday ? (
          <HomeworkEmptyCard
            title="ДЗ на сегодня нет"
            detail="Откройте пару в расписании, чтобы добавить задание"
            actionLabel="К расписанию"
            onAction={() => router.navigate('/schedule')}
          />
        ) : null}

        {showStats ? (
          <ThemedView style={styles.statsRow}>
            <ElevatedSurface style={styles.statCard} hairline={hairline}>
              <ThemedText type="small" themeColor="textSecondary">
                Сегодня
              </ThemedText>
              <ThemedText style={styles.statValue}>{todayStats.todo}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                осталось
              </ThemedText>
            </ElevatedSurface>
            <ElevatedSurface style={styles.statCard} hairline={hairline}>
              <ThemedText type="small" themeColor="textSecondary">
                Готово
              </ThemedText>
              <ThemedText style={styles.statValue}>
                {todayStats.done}
                <ThemedText style={styles.statValueMuted}> / {todayStats.tracked || '—'}</ThemedText>
              </ThemedText>
              {todayStats.tracked > 0 ? (
                <ThemedView style={[styles.progressTrack, { backgroundColor: theme.backgroundSelected }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.round((todayStats.done / todayStats.tracked) * 100)}%`,
                        backgroundColor: theme.accent,
                      },
                    ]}
                  />
                </ThemedView>
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  нет отметок
                </ThemedText>
              )}
            </ElevatedSurface>
          </ThemedView>
        ) : null}

        {weekSearchActive ? (
          <HomeworkWeekSearchSection
            now={now}
            query={search.query}
            allLessons={group.lessons}
            subgroup={profile.subgroup}
            homeworkMap={homeworkMap}
          />
        ) : null}

        {showSubjectList ? (
          <ThemedView style={styles.block}>
            <ThemedText style={styles.sectionTitle}>
              {weekSearchActive ? 'Сохранённые задания' : 'По предметам'}
            </ThemedText>
            {subjectGroups.map((subjectGroup) => (
              <ElevatedSurface key={subjectGroup.key} hairline={hairline} style={styles.subjectCard}>
                <ThemedView style={styles.subjectHero}>
                  <ThemedView style={[styles.subjectIcon, { backgroundColor: theme.accentSoft }]}>
                    <AppIcon ios="book.closed.fill" android="menu_book" color={theme.accent} size={20} />
                  </ThemedView>
                  <ThemedView style={styles.subjectHeader}>
                    <ThemedText style={styles.subjectTitle} numberOfLines={2}>
                      {subjectGroup.subject}
                    </ThemedText>
                    {subjectGroup.teacher ? (
                      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                        {subjectGroup.teacher}
                      </ThemedText>
                    ) : null}
                  </ThemedView>
                </ThemedView>
                {subjectGroup.dateBuckets.map((bucket, bucketIndex) => (
                  <ThemedView key={bucket.date} style={styles.dateBucket}>
                    {bucketIndex > 0 ? (
                      <View style={[styles.bucketDivider, { backgroundColor: hairline }]} />
                    ) : null}
                    <ThemedText type="smallBold" style={styles.dateHeading}>
                      {homeworkDateHeading(bucket.date, todayIso)}
                    </ThemedText>
                    {bucket.rows.map((row) => (
                      <HomeworkRow
                        key={row.key}
                        lessons={row.lessons}
                        date={bucket.date}
                        homeworkMap={homeworkMap}
                        entry={row.entry}
                        emptyLabel="Добавить"
                        nested
                      />
                    ))}
                  </ThemedView>
                ))}
              </ElevatedSurface>
            ))}
          </ThemedView>
        ) : null}

        {showEmptySearch ? (
          <HomeworkEmptyCard
            title="Ничего не найдено"
            detail="Нет пар и сохранённых заданий по этому запросу"
          />
        ) : null}

        {showRestDayEmpty ? (
          <HomeworkEmptyCard
            title={weekday === 7 ? 'Воскресенье — отдых' : 'Сегодня пар нет'}
            detail="Домашка появится вместе с расписанием на учебный день"
            actionLabel="К расписанию"
            onAction={() => router.navigate('/schedule')}
          />
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  headerGroup: {
    backgroundColor: 'transparent',
  },
  header: {
    gap: Spacing.one + 2,
  },
  headerEyebrow: {
    letterSpacing: 0.2,
    fontSize: 12,
    fontWeight: '600',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  screenTitle: {
    flex: 1,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  statCard: {
    flex: 1,
    gap: Spacing.one,
    padding: Spacing.three,
  },
  statValue: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  statValueMuted: {
    fontSize: 20,
    lineHeight: 32,
    fontWeight: '600',
    opacity: 0.45,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: Spacing.half,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  sectionTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  block: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  subjectCard: {
    padding: Spacing.three,
    gap: Spacing.one,
  },
  dateBucket: {
    gap: Spacing.one,
    backgroundColor: 'transparent',
  },
  bucketDivider: {
    height: StyleSheet.hairlineWidth,
    marginBottom: Spacing.half,
  },
  dateHeading: {
    fontSize: 13,
    letterSpacing: 0.1,
    textTransform: 'uppercase',
    opacity: 0.85,
  },
  subjectHero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    backgroundColor: 'transparent',
  },
  subjectIcon: {
    width: 40,
    height: 40,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectHeader: {
    flex: 1,
    gap: Spacing.half,
    backgroundColor: 'transparent',
  },
  subjectTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  empty: {
    padding: Spacing.five,
    alignItems: 'center',
    gap: Spacing.two,
  },
  emptyText: {
    textAlign: 'center',
    maxWidth: 280,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});