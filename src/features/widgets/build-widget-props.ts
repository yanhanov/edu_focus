import { Appearance } from 'react-native';

import { homeworkSummary } from '@/features/homework/lib/homework';
import {
  groupHomeworkStatus,
  groupLessonsBySubject,
  homeworkRowTimeColumn,
  pickHomeworkEntryForLessons,
} from '@/features/homework/lib/homework-subject';
import { loadHomeworkMap, type HomeworkMap } from '@/features/homework/lib/homework';
import { getCachedProfile, resolveColorScheme } from '@/features/profile/lib/profile';
import { getGroup } from '@/features/schedule/data/groups';
import {
  buildWidgetProps,
  formatDate,
  getLessonsForDate,
  getWeekday,
  toIsoDate,
  WEEKDAY_SHORT,
  type ScheduleWidgetProps,
} from '@/features/schedule/lib/schedule';
import type {
  HomeworkWidgetItem,
  HomeworkWidgetProps,
  NowWidgetProps,
  WidgetColorScheme,
} from '@/widgets/widget-props-types';
import { resolveNowLessonState } from '@/widgets/widget-lesson-state';

export type { HomeworkWidgetItem, HomeworkWidgetProps, NowWidgetProps } from '@/widgets/widget-props-types';

function resolveWidgetColorScheme(): WidgetColorScheme {
  return resolveColorScheme(getCachedProfile().theme, Appearance.getColorScheme());
}

export function buildNowWidgetProps(
  schedule: ScheduleWidgetProps,
  now = new Date(),
): NowWidgetProps {
  const state = resolveNowLessonState(schedule.today, now);
  return {
    todayLabel: schedule.todayLabel,
    kind: state.kind,
    badge: state.badge,
    title: state.title,
    meta: state.meta,
    place: state.place,
    remainingCount: state.remainingCount,
    colorScheme: schedule.colorScheme,
    updatedAt: schedule.updatedAt,
  };
}

export function buildHomeworkWidgetProps(
  now = new Date(),
  map?: HomeworkMap,
  colorScheme: WidgetColorScheme = 'light',
): HomeworkWidgetProps {
  const profile = getCachedProfile();
  const todayIso = toIsoDate(now);
  const lessons = getLessonsForDate(now, getGroup(profile.groupId).lessons, profile.subgroup);
  const subjectGroups = groupLessonsBySubject(lessons);

  let pendingCount = 0;
  let doneCount = 0;
  const items: HomeworkWidgetItem[] = [];

  for (const group of subjectGroups) {
    const status = groupHomeworkStatus(todayIso, group.lessons, map ?? {});
    if (status === 'todo') {
      pendingCount += 1;
    } else if (status === 'done') {
      doneCount += 1;
    }
    if (status === 'none') {
      continue;
    }
    const entry = pickHomeworkEntryForLessons(todayIso, group.lessons, map ?? {});
    const summary = homeworkSummary(entry);
    const { start, end } = homeworkRowTimeColumn(group.lessons);
    const preview =
      summary.text.trim() ||
      (summary.photoCount > 0 ? `Фото: ${summary.photoCount}` : '') ||
      (summary.linkCount > 0 ? `Ссылок: ${summary.linkCount}` : 'Запись без текста');

    items.push({
      subject: group.primaryLesson.subject,
      time: `${start}–${end}`,
      status: status === 'done' ? 'done' : 'todo',
      preview: preview.slice(0, 72),
    });
  }

  items.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'todo' ? -1 : 1;
    }
    return a.time.localeCompare(b.time);
  });

  return {
    todayLabel: `${WEEKDAY_SHORT[getWeekday(now)]}, ${formatDate(now)}`,
    pendingCount,
    doneCount,
    lessonCount: subjectGroups.length,
    items: items.slice(0, 6),
    colorScheme,
    updatedAt: now.getTime(),
  };
}

export async function buildAllWidgetSnapshots(now = new Date()) {
  const map = await loadHomeworkMap();
  const colorScheme = resolveWidgetColorScheme();
  const schedule: ScheduleWidgetProps = { ...buildWidgetProps(now), colorScheme };
  return {
    schedule,
    now: buildNowWidgetProps(schedule, now),
    homework: buildHomeworkWidgetProps(now, map, colorScheme),
  };
}
