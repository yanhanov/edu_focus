import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/shared/ui/app-icon';
import { HomeworkStatusChip } from '@/features/homework/components/homework-status-chip';
import { LessonTypeBadge } from '@/features/schedule/components/lesson-type-badge';
import { ElevatedSurface, onAccentColor, surfaceHairline } from '@/shared/ui/elevated-surface';
import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';
import { MaxContentWidth, Spacing } from '@/shared/theme/theme';
import { homeworkSummary, useHomeworkMap } from '@/features/homework/hooks/use-homework';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useNow } from '@/shared/hooks/use-now';
import { useProfile } from '@/features/profile/hooks/use-profile';
import { useTheme } from '@/shared/hooks/use-theme';
import {
  homeworkCompletionStatus,
  homeworkKey,
  listHomeworkEntries,
  setHomeworkDone,
  type HomeworkEntry,
} from '@/features/homework/lib/homework';
import {
  homeworkDateHeading,
  lessonSubjectKey,
  listSubjectHomeworkHistory,
} from '@/features/homework/lib/homework-subject';
import { removeExtraActivity } from '@/features/schedule/lib/extra-activities';
import {
  formatDate,
  formatPlace,
  getLessonById,
  getLessonsForDate,
  getNowStatus,
  getWeekday,
  isActivityLesson,
  LESSON_TYPE_LABELS,
  toIsoDate,
  WEEKDAY_SHORT,
  type Weekday,
} from '@/features/schedule/lib/schedule';
import { MaterialsSection } from '@/features/materials/components/materials-section';
import { requestScheduleLessonFocus } from '@/features/schedule/lib/schedule-focus';
import { syncScheduleWidget } from '@/widgets/sync-schedule-widget';

function parseDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export default function LessonScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const onAccent = onAccentColor(scheme);
  const insets = useSafeAreaInsets();
  const now = useNow();
  const { group, profile } = useProfile();
  const homeworkMap = useHomeworkMap();
  const params = useLocalSearchParams<{ lessonId?: string; date?: string }>();
  const lessonId = typeof params.lessonId === 'string' ? params.lessonId : '';
  const date = typeof params.date === 'string' ? params.date : '';
  const lesson = getLessonById(lessonId, group.lessons);
  const entry = homeworkMap[homeworkKey(date, lessonId)];
  const summary = homeworkSummary(entry);
  const status = homeworkCompletionStatus(entry);
  const todayIso = toIsoDate(now);
  const subjectKey = lesson ? lessonSubjectKey(lesson) : '';
  const history = listSubjectHomeworkHistory({
    subjectKey,
    excludeDate: date,
    saved: listHomeworkEntries(homeworkMap),
    resolveLesson: (id) => getLessonById(id, group.lessons),
  });

  const openHomework = (targetLessonId: string, targetDate: string) => {
    router.push({
      pathname: '/homework-entry',
      params: { lessonId: targetLessonId, date: targetDate },
    });
  };

  if (!lesson || !date) {
    return (
      <ThemedView style={[styles.screen, { paddingTop: insets.top + Spacing.three }]}>
        <ThemedText style={styles.padded}>Пара не найдена</ThemedText>
      </ThemedView>
    );
  }

  const lessonDate = parseDate(date);
  const weekday = getWeekday(lessonDate);
  const typeLabel = LESSON_TYPE_LABELS[lesson.type];
  const activity = isActivityLesson(lesson);
  const isCustomExtra = lesson.id.startsWith('extra-');
  const isToday = date === todayIso;
  const todayLessons = isToday ? getLessonsForDate(now, group.lessons, profile.subgroup) : [];
  const nowStatus = isToday ? getNowStatus(todayLessons, now) : null;
  const isCurrent = nowStatus?.kind === 'now' && nowStatus.lesson.id === lesson.id;
  const place = formatPlace(lesson);

  const openInSchedule = () => {
    if (weekday !== 7) {
      requestScheduleLessonFocus({ lessonId, weekday: weekday as Exclude<Weekday, 7> });
    }
    router.navigate('/schedule');
  };

  const removeFromSchedule = () => {
    Alert.alert('Удалить из расписания?', lesson.subject, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => {
          void removeExtraActivity(profile.groupId, lesson.id).then(() => {
            syncScheduleWidget();
            router.back();
          });
        },
      },
    ]);
  };

  const toggleDone = () => {
    if (!summary.hasContent && status === 'none') {
      openHomework(lessonId, date);
      return;
    }
    void setHomeworkDone(date, lessonId, status !== 'done');
  };

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.three,
            paddingBottom: insets.bottom + Spacing.five,
            maxWidth: MaxContentWidth,
          },
        ]}>
        <ThemedView style={styles.navRow}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            style={({ pressed }) => [
              styles.iconButton,
              { borderColor: hairline, backgroundColor: theme.surface },
              pressed && styles.pressed,
            ]}>
            <AppIcon ios="chevron.left" android="arrow_back" color={theme.text} size={20} />
          </Pressable>
          <ThemedView style={styles.navCenter}>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {WEEKDAY_SHORT[weekday]} · {formatDate(lessonDate)}
            </ThemedText>
          </ThemedView>
          <ThemedView style={styles.navEnd}>
            {isCustomExtra ? (
              <Pressable
                onPress={removeFromSchedule}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.iconButton,
                  { borderColor: hairline, backgroundColor: theme.surface },
                  pressed && styles.pressed,
                ]}>
                <AppIcon ios="trash" android="delete" color={theme.textSecondary} size={18} />
              </Pressable>
            ) : (
              <Pressable
                onPress={openInSchedule}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.iconButton,
                  { borderColor: hairline, backgroundColor: theme.surface },
                  pressed && styles.pressed,
                ]}>
                <AppIcon ios="calendar" android="calendar_month" color={theme.text} size={18} />
              </Pressable>
            )}
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.hero}>
          <ThemedView style={styles.heroBadges}>
            <LessonTypeBadge type={lesson.type} highlighted={isCurrent} />
            {isCurrent ? (
              <ThemedView style={[styles.liveStrip, { backgroundColor: theme.accent }]}>
                <View style={[styles.liveDot, { backgroundColor: onAccent }]} />
                <ThemedText type="smallBold" style={{ color: onAccent, fontSize: 11 }}>
                  Сейчас идёт
                </ThemedText>
              </ThemedView>
            ) : null}
          </ThemedView>
          <ThemedText style={styles.subjectTitle} numberOfLines={4}>
            {lesson.subject}
          </ThemedText>
          <ThemedView
            style={[
              styles.timePill,
              {
                backgroundColor: isCurrent ? theme.accentSoft : theme.backgroundSelected,
                borderColor: isCurrent ? theme.accent : hairline,
              },
            ]}>
            <AppIcon
              ios="clock.fill"
              android="schedule"
              color={isCurrent ? theme.accent : theme.textSecondary}
              size={18}
            />
            <ThemedText
              style={[
                styles.timeText,
                isCurrent ? { color: theme.accent } : undefined,
              ]}>
              {lesson.start} – {lesson.end}
            </ThemedText>
          </ThemedView>
        </ThemedView>

        {lesson.teacher || place || lesson.subgroup ? (
          <ElevatedSurface
            hairline={hairline}
            tintColor={isCurrent ? theme.accentSoft : undefined}
            style={[styles.detailsCard, isCurrent && { borderColor: theme.accent }]}>
            {lesson.teacher ? (
              <DetailLine
                icon={{ ios: 'person.fill', android: 'person' }}
                label={lesson.teacher}
              />
            ) : null}
            {place ? (
              <DetailLine icon={{ ios: 'mappin.and.ellipse', android: 'place' }} label={place} />
            ) : null}
            {lesson.subgroup ? (
              <DetailLine
                icon={{ ios: 'person.2.fill', android: 'group' }}
                label={`Подгруппа ${lesson.subgroup}`}
              />
            ) : null}
          </ElevatedSurface>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            {typeLabel}
          </ThemedText>
        )}

        <MaterialsSection subjectKey={subjectKey} />

        <ThemedView style={styles.hwHeader}>
          <ThemedText style={styles.sectionTitle}>{activity ? 'Заметки' : 'Домашка'}</ThemedText>
          {!activity && (status === 'done' || status === 'todo') ? (
            <HomeworkStatusChip
              status={status}
              onToggle={toggleDone}
            />
          ) : null}
        </ThemedView>

        <Pressable onPress={() => openHomework(lessonId, date)} style={({ pressed }) => pressed && styles.pressed}>
          <ElevatedSurface hairline={hairline} shadow style={styles.hwCard}>
            {summary.hasContent ? (
              <ThemedView style={styles.hwFilled}>
                {entry?.photos.length ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.photoRow}>
                    {entry.photos.map((photo) => (
                      <Image key={photo.id} source={{ uri: photo.uri }} style={styles.hwPhoto} />
                    ))}
                  </ScrollView>
                ) : null}
                {summary.text ? (
                  <ThemedText type="default" style={styles.hwText} numberOfLines={8}>
                    {summary.text}
                  </ThemedText>
                ) : null}
                {entry?.links.length ? (
                  <ThemedView style={styles.linkRow}>
                    {entry.links.slice(0, 3).map((link) => (
                      <Pressable
                        key={link.id}
                        onPress={() => {
                          void openBrowserAsync(link.url, {
                            presentationStyle: WebBrowserPresentationStyle.AUTOMATIC,
                          });
                        }}
                        style={({ pressed }) => [
                          styles.linkChip,
                          { backgroundColor: theme.backgroundSelected, borderColor: hairline },
                          pressed && styles.pressed,
                        ]}>
                        <AppIcon ios="link" android="link" color={theme.accent} size={14} />
                        <ThemedText type="smallBold" style={{ color: theme.accent }} numberOfLines={1}>
                          {linkHost(link.url)}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </ThemedView>
                ) : null}
              </ThemedView>
            ) : (
              <ThemedView style={styles.hwEmpty}>
                <ThemedView style={[styles.hwEmptyIcon, { backgroundColor: theme.accentSoft }]}>
                  <AppIcon
                    ios={activity ? 'note.text' : 'square.and.pencil'}
                    android={activity ? 'edit_note' : 'edit_note'}
                    color={theme.accent}
                    size={22}
                  />
                </ThemedView>
                <ThemedText type="smallBold" style={styles.hwEmptyTitle}>
                  {activity ? 'Пока без заметок' : 'ДЗ ещё не записано'}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.hwEmptyHint}>
                  {activity
                    ? 'Время, место, ссылка на регистрацию — всё в одном месте'
                    : 'Текст, фото со страницы или ссылки — напоминание, если не отмечено готово'}
                </ThemedText>
              </ThemedView>
            )}

            <ThemedView style={[styles.hwCta, { backgroundColor: theme.accent }]}>
              <ThemedText type="smallBold" style={{ color: onAccent, flex: 1 }}>
                {summary.hasContent
                  ? activity
                    ? 'Редактировать заметки'
                    : 'Открыть запись'
                  : activity
                    ? 'Добавить заметку'
                    : 'Записать ДЗ'}
              </ThemedText>
              <AppIcon ios="arrow.right" android="arrow_forward" color={onAccent} size={18} />
            </ThemedView>
          </ElevatedSurface>
        </Pressable>

        {!activity ? (
          <ThemedView style={styles.actionRow}>
            <SecondaryAction
              hairline={hairline}
              icon={{ ios: 'checkmark.circle', android: 'check_circle' }}
              label={status === 'done' ? 'Снова в работе' : 'Отметить готово'}
              onPress={toggleDone}
            />
            <SecondaryAction
              hairline={hairline}
              icon={{ ios: 'calendar', android: 'calendar_month' }}
              label="В расписании"
              onPress={openInSchedule}
            />
          </ThemedView>
        ) : null}

        {!activity && history.length > 0 ? (
          <ThemedView style={styles.historyBlock}>
            <ThemedText style={styles.sectionTitle}>Раньше по предмету</ThemedText>
            <ElevatedSurface hairline={hairline} style={styles.historySurface}>
              {history.slice(0, 5).map((item, index) => (
                <HomeworkHistoryRow
                  key={`${item.date}:${item.entry.lessonId}`}
                  date={item.date}
                  todayIso={todayIso}
                  entry={item.entry}
                  hairline={hairline}
                  showDivider={index < Math.min(history.length, 5) - 1}
                  onPress={() => openHomework(item.entry.lessonId, item.date)}
                />
              ))}
            </ElevatedSurface>
            {history.length > 5 ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.historyMore}>
                ещё {history.length - 5} {history.length - 5 === 1 ? 'запись' : 'записей'}
              </ThemedText>
            ) : null}
          </ThemedView>
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

function DetailLine({
  icon,
  label,
}: {
  icon: { ios: string; android: string };
  label: string;
}) {
  const theme = useTheme();
  return (
    <ThemedView style={styles.detailLine}>
      <AppIcon ios={icon.ios} android={icon.android} color={theme.textSecondary} size={17} />
      <ThemedText type="default" style={styles.detailText} numberOfLines={2}>
        {label}
      </ThemedText>
    </ThemedView>
  );
}

function SecondaryAction({
  hairline,
  icon,
  label,
  onPress,
}: {
  hairline: string;
  icon: { ios: string; android: string };
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.secondaryAction, pressed && styles.pressed, { flex: 1 }]}>
      <ElevatedSurface hairline={hairline} style={styles.secondaryInner}>
        <AppIcon ios={icon.ios} android={icon.android} color={theme.text} size={18} />
        <ThemedText type="smallBold" numberOfLines={2} style={styles.secondaryLabel}>
          {label}
        </ThemedText>
      </ElevatedSurface>
    </Pressable>
  );
}

function HomeworkHistoryRow({
  date,
  todayIso,
  entry,
  hairline,
  showDivider,
  onPress,
}: {
  date: string;
  todayIso: string;
  entry: HomeworkEntry;
  hairline: string;
  showDivider: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const summary = homeworkSummary(entry);
  const status = homeworkCompletionStatus(entry);
  const heading = homeworkDateHeading(date, todayIso);

  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView
        style={[
          styles.historyRow,
          showDivider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: hairline },
        ]}>
        <ThemedView style={styles.historyDateCol}>
          <ThemedText type="smallBold" numberOfLines={2} style={styles.historyDateText}>
            {heading}
          </ThemedText>
        </ThemedView>
        <ThemedView style={styles.historyMain}>
          {summary.text ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              {summary.text}
            </ThemedText>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {summary.photoCount > 0 ? `Фото: ${summary.photoCount}` : 'Без текста'}
            </ThemedText>
          )}
          <ThemedView style={styles.historyMeta}>
            {status === 'done' || status === 'todo' ? (
              <HomeworkStatusChip status={status} compact />
            ) : null}
            <AppIcon ios="chevron.right" android="chevron_right" color={theme.textSecondary} size={14} />
          </ThemedView>
        </ThemedView>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  padded: {
    paddingHorizontal: Spacing.four,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.one,
    backgroundColor: 'transparent',
  },
  navCenter: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  navEnd: {
    minWidth: 44,
    alignItems: 'flex-end',
    backgroundColor: 'transparent',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: Spacing.three + 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    gap: Spacing.two + 2,
    paddingTop: Spacing.one,
    backgroundColor: 'transparent',
  },
  heroBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  subjectTitle: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  timePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three + 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  timeText: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.2,
  },
  detailsCard: {
    padding: Spacing.four,
    gap: Spacing.two + 2,
  },
  detailLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    backgroundColor: 'transparent',
  },
  detailText: {
    flex: 1,
    minWidth: 0,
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
  hwHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    marginTop: Spacing.one,
    backgroundColor: 'transparent',
  },
  sectionTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: -0.25,
  },
  hwCard: {
    overflow: 'hidden',
  },
  hwFilled: {
    padding: Spacing.four,
    gap: Spacing.three,
    backgroundColor: 'transparent',
  },
  hwText: {
    fontSize: 16,
    lineHeight: 24,
  },
  photoRow: {
    gap: Spacing.two,
  },
  hwPhoto: {
    width: 88,
    height: 88,
    borderRadius: Spacing.two + 2,
  },
  linkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  linkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: '100%',
  },
  hwEmpty: {
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  hwEmptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hwEmptyTitle: {
    fontSize: 16,
  },
  hwEmptyHint: {
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 20,
  },
  hwCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two + 4,
    paddingHorizontal: Spacing.four,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  secondaryAction: {
    minWidth: 0,
  },
  secondaryInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
  },
  secondaryLabel: {
    flex: 1,
    minWidth: 0,
  },
  historyBlock: {
    gap: Spacing.two,
    marginTop: Spacing.one,
    backgroundColor: 'transparent',
  },
  historySurface: {
    paddingHorizontal: Spacing.three,
  },
  historyRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    backgroundColor: 'transparent',
  },
  historyDateCol: {
    width: 72,
    backgroundColor: 'transparent',
  },
  historyDateText: {
    fontSize: 13,
    lineHeight: 18,
  },
  historyMain: {
    flex: 1,
    gap: Spacing.one,
    minWidth: 0,
    backgroundColor: 'transparent',
  },
  historyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  historyMore: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.82,
  },
});