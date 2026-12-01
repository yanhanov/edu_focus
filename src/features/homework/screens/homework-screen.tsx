import { useMemo } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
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
import { HomeworkRow } from '@/features/homework/components/homework-row';
import { HomeworkWeekSearchSection } from '@/features/homework/components/homework-week-search-section';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useNow } from '@/shared/hooks/use-now';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { useTheme } from '@/shared/hooks/use-theme';
import { groupHomeworkBySubject, homeworkDateHeading } from '@/features/homework/lib/homework-subject';
import { listHomeworkEntries } from '@/features/homework/lib/homework';
import {
  getMatchingLessonsForWeek,
  isIsoInStudyWeek,
} from '@/features/schedule/lib/week-search';
import {
  formatDate,
  getLessonById,
  getLessonsForDate,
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
  const weekSearchActive = search.query.trim().length > 0;
  const todayLessons = getLessonsForDate(now, group.lessons, profile.subgroup);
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

        {weekSearchActive ? (
          <HomeworkWeekSearchSection
            now={now}
            query={search.query}
            allLessons={group.lessons}
            subgroup={profile.subgroup}
            homeworkMap={homeworkMap}
          />
        ) : null}

        {subjectGroups.length > 0 ? (
          <ThemedView style={styles.block}>
            <ThemedText style={styles.sectionTitle}>
              {weekSearchActive ? 'Сохранённые задания' : 'По предметам'}
            </ThemedText>
            {subjectGroups.map((subjectGroup) => (
              <ElevatedSurface key={subjectGroup.key} hairline={hairline} style={styles.subjectCard}>
                <ThemedView style={styles.subjectHeader}>
                  <ThemedText type="smallBold" style={styles.subjectTitle}>
                    {subjectGroup.subject}
                  </ThemedText>
                  {subjectGroup.teacher ? (
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                      {subjectGroup.teacher}
                    </ThemedText>
                  ) : null}
                </ThemedView>
                {subjectGroup.dateBuckets.map((bucket) => (
                  <ThemedView key={bucket.date} style={styles.dateBucket}>
                    <ThemedText type="smallBold">{homeworkDateHeading(bucket.date, todayIso)}</ThemedText>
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
          <ElevatedSurface hairline={hairline} style={styles.empty}>
            <ThemedText type="smallBold">Ничего не найдено</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Нет пар и сохранённых заданий по этому запросу
            </ThemedText>
          </ElevatedSurface>
        ) : null}

        {!showEmptySearch && !weekSearchActive && subjectGroups.length === 0 ? (
          <ElevatedSurface hairline={hairline} style={styles.empty}>
            <ThemedView style={[styles.emptyIcon, { backgroundColor: theme.accentSoft }]}>
              <AppIcon ios="note.text" android="edit_note" color={theme.accent} size={28} />
            </ThemedView>
            <ThemedText type="smallBold">Пока нет заданий</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Откройте пару в расписании или вернитесь в учебный день
            </ThemedText>
          </ElevatedSurface>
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
    gap: Spacing.four,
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
  sectionTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  block: {
    gap: Spacing.three,
    backgroundColor: 'transparent',
  },
  subjectCard: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  subjectHeader: {
    gap: 2,
    backgroundColor: 'transparent',
  },
  subjectTitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  dateBucket: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  empty: {
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});