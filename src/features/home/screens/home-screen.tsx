import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/shared/ui/app-icon';
import {
  cardShadow,
  ElevatedSurface,
  onAccentColor,
  surfaceHairline,
} from '@/shared/ui/elevated-surface';
import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/shared/theme/theme';
import type { Lesson } from '@/features/schedule/data/schedule-11701126';
import { HomeworkStatusChip } from '@/features/homework/components/homework-status-chip';
import { LessonTypeBadge } from '@/features/schedule/components/lesson-type-badge';
import { homeworkSummary, useHomeworkMap } from '@/features/homework/hooks/use-homework';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useNow } from '@/shared/hooks/use-now';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { useTheme } from '@/shared/hooks/use-theme';
import {
  formatLessonTimes,
  homeworkRowTimeColumn,
  groupHomeworkStatus,
  groupHomeworkCounts,
  groupLessonsBySubject,
  pickHomeworkEntryForLessons,
} from '@/features/homework/lib/homework-subject';
import {
  homeworkCompletionStatus,
  homeworkKey,
  setHomeworkDone,
  type HomeworkMap,
} from '@/features/homework/lib/homework';
import {
  addDays,
  currentMinutes,
  describeNowStatus,
  formatDate,
  formatPlace,
  getLessonsForDate,
  getPublicHolidayOnDate,
  getNowStatus,
  getWeekParity,
  getWeekday,
  minutesFromMidnight,
  toIsoDate,
  WEEKDAY_LABELS,
  WEEKDAY_SHORT,
  weekParityLabel,
  type NowStatus,
  type Weekday,
} from '@/features/schedule/lib/schedule';
import { requestScheduleLessonFocus } from '@/features/schedule/lib/schedule-focus';
import { syncScheduleWidget } from '@/widgets/sync-schedule-widget';

function openHomeworkTab() {
  router.navigate('/homework');
}

function openScheduleFocusedLesson(weekday: Weekday, lessonId: string) {
  if (weekday !== 7 && lessonId) {
    requestScheduleLessonFocus({ lessonId, weekday });
  }
  router.navigate('/schedule');
}

export default function HomeScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const { group, profile } = useProfile();
  const homeworkMap = useHomeworkMap();
  const weekday = getWeekday(now);
  const weekLabel = weekParityLabel(getWeekParity(now));
  const todayLessons = getLessonsForDate(now, group.lessons, profile.subgroup);
  const tomorrow = addDays(now, 1);
  const tomorrowLessons = getLessonsForDate(tomorrow, group.lessons, profile.subgroup);
  const todayHoliday = getPublicHolidayOnDate(now);
  const nowStatus = getNowStatus(todayLessons, now);
  const statusCopy = describeNowStatus(nowStatus, weekday, todayHoliday?.localName);
  const currentLesson =
    nowStatus.kind === 'now'
      ? nowStatus.lesson
      : nowStatus.kind === 'upcoming' || nowStatus.kind === 'break'
        ? nowStatus.next
        : undefined;
  const todayIso = toIsoDate(now);
  const nowMinutes = currentMinutes(now);
  const todaySubjectGroups = groupLessonsBySubject(todayLessons);
  const homeworkToday = groupHomeworkCounts(todayIso, todayLessons, homeworkMap);
  const pendingHomeworkCount = homeworkToday.todo;
  const doneToday = todayLessons.filter((lesson) => minutesFromMidnight(lesson.end) <= nowMinutes).length;
  const progressRatio = todayLessons.length > 0 ? doneToday / todayLessons.length : 0;
  const heroHeadline = currentLesson?.subject ?? statusCopy.title;
  const heroSubline = currentLesson
    ? `${currentLesson.start}–${currentLesson.end}${
        formatPlace(currentLesson) ? ` · ${formatPlace(currentLesson)}` : ''
      }`
    : statusCopy.detail;
  const onAccent = onAccentColor(scheme);
  const hairline = surfaceHairline(scheme);

  useEffect(() => {
    syncScheduleWidget(now);
  }, [now]);

  const openCurrentHomework = () => {
    if (!currentLesson) {
      router.navigate('/schedule');
      return;
    }
    router.push({
      pathname: '/lesson',
      params: { lessonId: currentLesson.id, date: todayIso },
    });
  };

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.four,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
          },
        ]}>
        <ThemedView style={styles.header}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.greeting}>
            {greetingForHour(now.getHours())}
          </ThemedText>
          <ThemedText style={styles.dayTitle}>{WEEKDAY_LABELS[weekday]}</ThemedText>
          <ThemedView style={styles.headerMeta}>
            <ThemedView style={[styles.weekPill, { backgroundColor: theme.accentSoft, borderColor: hairline }]}>
              <ThemedText type="smallBold" style={{ color: theme.accent }}>
                {weekLabel}
              </ThemedText>
            </ThemedView>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.headerMetaText}>
              {formatDate(now)} · {group.id}
              {profile.subgroup ? ` · п/г ${profile.subgroup}` : ''}
            </ThemedText>
          </ThemedView>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {group.specialty}
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.quickRow}>
          <QuickAction
            icon={{ ios: 'book.closed.fill', android: 'menu_book' }}
            label="Домашка"
            onPress={openHomeworkTab}
          />
          <QuickAction
            icon={{ ios: 'calendar', android: 'calendar_month' }}
            label="Расписание"
            onPress={() => router.navigate('/schedule')}
          />
        </ThemedView>

        <ThemedView style={styles.statsRow}>
          <Pressable
            onPress={() => {
              const first = currentLesson?.id ?? todayLessons[0]?.id ?? '';
              openScheduleFocusedLesson(weekday, first);
            }}
            style={({ pressed }) => [styles.statPressable, pressed && styles.pressed]}>
            <ElevatedSurface style={styles.statCard} hairline={hairline}>
              <ThemedText type="small" themeColor="textSecondary">
                Пары сегодня
              </ThemedText>
              <ThemedText style={styles.statValue}>
                {doneToday}
                <ThemedText style={styles.statValueMuted}> / {todayLessons.length || '—'}</ThemedText>
              </ThemedText>
              {todayLessons.length > 0 ? (
                <ThemedView style={[styles.progressTrack, { backgroundColor: theme.backgroundSelected }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.round(progressRatio * 100)}%`, backgroundColor: theme.accent },
                    ]}
                  />
                </ThemedView>
              ) : null}
            </ElevatedSurface>
          </Pressable>
          <Pressable
            onPress={openHomeworkTab}
            style={({ pressed }) => [styles.statPressable, pressed && styles.pressed]}>
            <ElevatedSurface style={styles.statCard} hairline={hairline}>
              <ThemedText type="small" themeColor="textSecondary">
                ДЗ на сегодня
              </ThemedText>
              <ThemedText style={styles.statValue}>
                {homeworkToday.todo > 0
                  ? homeworkToday.todo
                  : homeworkToday.tracked > 0
                    ? 0
                    : '—'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {homeworkToday.todo > 0
                  ? 'осталось сделать'
                  : homeworkToday.tracked > 0
                    ? 'всё сделано'
                    : todayLessons.length === 0
                      ? 'пар нет'
                      : 'не задавали'}
              </ThemedText>
            </ElevatedSurface>
          </Pressable>
        </ThemedView>

        <Pressable onPress={openCurrentHomework} style={({ pressed }) => pressed && styles.pressed}>
          <ElevatedSurface
            tintColor={theme.accentSoft}
            shadow
            style={styles.nowCard}
            hairline={hairline}>
            <ThemedView style={styles.nowCardInner}>
              <ThemedView style={styles.nowTop}>
                <StatusBadge status={nowStatus} hairline={hairline} />
                {nowStatus.kind === 'now' ? (
                  <ThemedView style={[styles.livePill, { backgroundColor: theme.accent }]}>
                    <ThemedText type="smallBold" style={{ color: onAccent, fontSize: 11 }}>
                      LIVE
                    </ThemedText>
                  </ThemedView>
                ) : null}
              </ThemedView>
              <ThemedText style={styles.nowHeadline} numberOfLines={2}>
                {heroHeadline}
              </ThemedText>
              <ThemedText type="default" themeColor="textSecondary" numberOfLines={2}>
                {heroSubline}
              </ThemedText>
              <ThemedView style={[styles.primaryCta, { backgroundColor: theme.accent }]}>
                <ThemedText type="smallBold" style={{ color: onAccent, flex: 1 }}>
                  {currentLesson ? 'Открыть пару' : 'Смотреть расписание'}
                </ThemedText>
                <AppIcon ios="arrow.right" android="arrow_forward" color={onAccent} size={18} />
              </ThemedView>
            </ThemedView>
          </ElevatedSurface>
        </Pressable>

        <ThemedView style={styles.section}>
          <SectionHeader
            title="Сегодня"
            subtitle={
              pendingHomeworkCount > 0
                ? `${todayLessons.length} ${pairsLabel(todayLessons.length)} · ДЗ: ${pendingHomeworkCount}`
                : `${todayLessons.length} ${pairsLabel(todayLessons.length)}`
            }
            action="Всё"
            onAction={() => router.navigate('/schedule')}
          />
          {todayLessons.length === 0 ? (
            <ElevatedSurface style={styles.emptyCard} hairline={hairline}>
              <ThemedText type="small" themeColor="textSecondary">
                {weekday === 7 ? 'Воскресенье — отдых' : 'На сегодня пар нет'}
              </ThemedText>
            </ElevatedSurface>
          ) : (
            <ThemedView style={styles.timeline}>
              {todaySubjectGroups.map((subjectGroup, index) => (
                <LessonTimelineRow
                  key={subjectGroup.key}
                  lessons={subjectGroup.lessons}
                  date={todayIso}
                  weekday={weekday}
                  status={nowStatus}
                  nowMinutes={nowMinutes}
                  homeworkMap={homeworkMap}
                  hairline={hairline}
                  showRail={index < todaySubjectGroups.length - 1}
                />
              ))}
            </ThemedView>
          )}
        </ThemedView>

        <ThemedView style={styles.section}>
          <SectionHeader
            title="Завтра"
            subtitle={`${WEEKDAY_SHORT[getWeekday(tomorrow)]} · ${tomorrowLessons.length} ${pairsLabel(tomorrowLessons.length)}`}
          />
          {tomorrowLessons.length === 0 ? (
            <ElevatedSurface style={styles.emptyCard} hairline={hairline}>
              <ThemedText type="small" themeColor="textSecondary">
                Завтра пар нет
              </ThemedText>
            </ElevatedSurface>
          ) : (
            <ElevatedSurface style={styles.tomorrowCard} hairline={hairline}>
              {tomorrowLessons.slice(0, 4).map((lesson, index) => (
                <ThemedView key={lesson.id} style={[styles.tomorrowRow, index > 0 && { marginTop: Spacing.two }]}>
                  <ThemedView style={[styles.tomorrowTimeBadge, { backgroundColor: theme.backgroundSelected }]}>
                    <ThemedText type="smallBold" style={{ fontVariant: ['tabular-nums'] }}>
                      {lesson.start}
                    </ThemedText>
                  </ThemedView>
                  <ThemedText type="smallBold" style={styles.tomorrowSubject} numberOfLines={1}>
                    {lesson.subject}
                  </ThemedText>
                  <LessonTypeBadge type={lesson.type} />
                </ThemedView>
              ))}
              {tomorrowLessons.length > 4 ? (
                <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.two }}>
                  ещё {tomorrowLessons.length - 4} {pairsLabel(tomorrowLessons.length - 4)}
                </ThemedText>
              ) : null}
            </ElevatedSurface>
          )}
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: { ios: string; android: string };
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}>
      <ElevatedSurface hairline={hairline} style={styles.quickActionInner}>
        <AppIcon ios={icon.ios} android={icon.android} color={theme.accent} size={20} />
        <ThemedText type="smallBold">{label}</ThemedText>
      </ElevatedSurface>
    </Pressable>
  );
}

function StatusBadge({
  status,
  hairline,
}: {
  status: NowStatus;
  hairline: string;
}) {
  const theme = useTheme();
  const config =
    status.kind === 'now'
      ? { label: 'Идёт пара', dot: true }
      : status.kind === 'upcoming'
        ? { label: 'Скоро', dot: false }
        : status.kind === 'break'
          ? { label: 'Перемена', dot: false }
          : status.kind === 'done'
            ? { label: 'День завершён', dot: false }
            : { label: 'Свободно', dot: false };

  return (
    <ThemedView style={[styles.badge, { backgroundColor: theme.background, borderColor: hairline }]}>
      {config.dot ? <ThemedView style={[styles.liveDot, { backgroundColor: theme.accent }]} /> : null}
      <ThemedText type="smallBold">{config.label}</ThemedText>
    </ThemedView>
  );
}

function SectionHeader({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle: string;
  action?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  return (
    <ThemedView style={styles.sectionHeader}>
      <ThemedView style={styles.sectionTitles}>
        <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {subtitle}
        </ThemedText>
      </ThemedView>
      {action && onAction ? (
        <Pressable onPress={onAction} style={({ pressed }) => pressed && styles.pressed}>
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            {action}
          </ThemedText>
        </Pressable>
      ) : null}
    </ThemedView>
  );
}

function LessonTimelineRow({
  lessons,
  date,
  weekday,
  status,
  nowMinutes,
  homeworkMap,
  hairline,
  showRail,
}: {
  lessons: Lesson[];
  date: string;
  weekday: Weekday;
  status: NowStatus;
  nowMinutes: number;
  homeworkMap: HomeworkMap;
  hairline: string;
  showRail: boolean;
}) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const lesson = lessons[0]!;
  const lastLesson = lessons[lessons.length - 1]!;
  const lessonIds = new Set(lessons.map((item) => item.id));
  const isNow = status.kind === 'now' && lessonIds.has(status.lesson.id);
  const isPast = minutesFromMidnight(lastLesson.end) <= nowMinutes;
  const isNext =
    (status.kind === 'upcoming' || status.kind === 'break') && lessonIds.has(status.next.id);
  const entry = pickHomeworkEntryForLessons(date, lessons, homeworkMap);
  const hwStatus = groupHomeworkStatus(date, lessons, homeworkMap);
  const summary = homeworkSummary(entry);
  const openLessonId = entry?.lessonId ?? lesson.id;
  const { start: timeStart, end: timeEnd } = homeworkRowTimeColumn(lessons);
  const slotTimes = lessons.length > 1 ? formatLessonTimes(lessons) : null;

  return (
    <ThemedView style={styles.timelineRow}>
      <ThemedView style={styles.timelineRail}>
        <ThemedView
          style={[
            styles.timelineDot,
            { borderColor: hairline, backgroundColor: theme.background },
            isNow && { backgroundColor: theme.accent, borderColor: theme.accent },
            isNext && !isNow && { borderColor: theme.accent },
            isPast && !isNow && { opacity: 0.45 },
          ]}
        />
        <View
          style={[
            styles.timelineLine,
            { backgroundColor: theme.backgroundSelected },
            !showRail && styles.timelineLineLast,
          ]}
        />
      </ThemedView>
      <Pressable
        onPress={() => openScheduleFocusedLesson(weekday, openLessonId)}
        style={({ pressed }) => [styles.timelineCardWrap, pressed && styles.pressed]}>
        <ThemedView
          type="surface"
          style={[
            styles.lessonRow,
            cardShadow(scheme, isNow),
            { borderColor: hairline },
            isNow && {
              backgroundColor: theme.accentSoft,
              borderColor: theme.accent,
            },
            isNext && !isNow && { borderColor: theme.backgroundSelected, borderWidth: 1 },
            isPast && !isNow && styles.lessonPast,
          ]}>
          <ThemedView style={styles.lessonTime}>
            <ThemedText
              type="smallBold"
              themeColor={isPast && !isNow ? 'textSecondary' : undefined}
              style={[isNow ? { color: theme.accent } : undefined, { fontVariant: ['tabular-nums'] }]}>
              {timeStart}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontVariant: ['tabular-nums'] }}>
              {timeEnd}
            </ThemedText>
          </ThemedView>
          <ThemedView style={styles.lessonBody}>
            <ThemedView style={[styles.lessonTitleRow, { backgroundColor: 'transparent' }]}>
              <ThemedText
                type="smallBold"
                themeColor={isPast && !isNow ? 'textSecondary' : undefined}
                numberOfLines={2}
                style={styles.lessonSubject}>
                {lesson.subject}
              </ThemedText>
              <LessonTypeBadge type={lesson.type} highlighted={isNow} />
            </ThemedView>
            {formatPlace(lesson) ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {formatPlace(lesson)}
              </ThemedText>
            ) : null}
            {slotTimes ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                {slotTimes}
              </ThemedText>
            ) : null}
            {summary.text ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {summary.text}
              </ThemedText>
            ) : null}
            {hwStatus !== 'none' ? (
              <HomeworkStatusChip
                status={hwStatus === 'done' ? 'done' : 'todo'}
                compact
                onToggle={() => {
                  const nextDone = hwStatus !== 'done';
                  for (const item of lessons) {
                    const itemStatus = homeworkCompletionStatus(homeworkMap[homeworkKey(date, item.id)]);
                    if (itemStatus !== 'none') {
                      void setHomeworkDone(date, item.id, nextDone);
                    }
                  }
                }}
              />
            ) : null}
          </ThemedView>
        </ThemedView>
      </Pressable>
    </ThemedView>
  );
}

function greetingForHour(hour: number): string {
  if (hour < 5) {
    return 'Доброй ночи';
  }
  if (hour < 12) {
    return 'Доброе утро';
  }
  if (hour < 18) {
    return 'Добрый день';
  }
  return 'Добрый вечер';
}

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
  header: {
    gap: Spacing.one + 2,
  },
  greeting: {
    letterSpacing: 0.2,
    textTransform: 'uppercase',
    fontSize: 12,
    fontWeight: '600',
  },
  dayTitle: {
    fontSize: 40,
    lineHeight: 44,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  headerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: 'transparent',
    flexWrap: 'wrap',
  },
  headerMetaText: {
    flex: 1,
    minWidth: 120,
  },
  weekPill: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: Spacing.half + 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  quickAction: {
    flex: 1,
  },
  quickActionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two + 4,
    borderRadius: Spacing.four,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  statPressable: {
    flex: 1,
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
    marginTop: Spacing.one,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  nowCard: {
    borderRadius: Spacing.four + 4,
  },
  nowCardInner: {
    padding: Spacing.four,
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  nowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  nowHeadline: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  livePill: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half + 2,
    borderRadius: 999,
  },
  primaryCta: {
    marginTop: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two + 4,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three + 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half + 2,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  section: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  sectionTitles: {
    gap: 2,
    backgroundColor: 'transparent',
    flex: 1,
  },
  sectionTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  emptyCard: {
    padding: Spacing.four,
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
    marginTop: Spacing.three + 2,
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
  timelineCardWrap: {
    flex: 1,
    minWidth: 0,
  },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three + 4,
    borderWidth: StyleSheet.hairlineWidth,
  },
  lessonPast: {
    opacity: 0.78,
  },
  lessonTime: {
    minWidth: 52,
    gap: 2,
    backgroundColor: 'transparent',
    paddingTop: 2,
  },
  lessonBody: {
    flex: 1,
    gap: 4,
    backgroundColor: 'transparent',
  },
  lessonTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  lessonSubject: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    lineHeight: 20,
  },
  tomorrowCard: {
    padding: Spacing.three,
    gap: Spacing.one,
  },
  tomorrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  tomorrowTimeBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half + 2,
    borderRadius: Spacing.two,
    minWidth: 56,
    alignItems: 'center',
  },
  tomorrowSubject: {
    flex: 1,
    minWidth: 0,
  },
  pressed: {
    opacity: 0.82,
  },
});