import { homeworkSummary } from '@/features/homework/lib/homework';
import {
  groupHomeworkStatus,
  groupLessonsBySubject,
  homeworkRowTimeColumn,
  pickHomeworkEntryForLessons,
} from '@/features/homework/lib/homework-subject';
import { loadHomeworkMap, type HomeworkMap } from '@/features/homework/lib/homework';
import { getCachedProfile } from '@/features/profile/lib/profile';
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
} from '@/widgets/widget-props-types';
import { resolveNowLessonState } from '@/widgets/widget-lesson-state';

export type { HomeworkWidgetItem, HomeworkWidgetProps, NowWidgetProps } from '@/widgets/widget-props-types';

export function buildNowWidgetProps(
  schedule: ScheduleWidgetProps,
  now = new Date(),
): NowWidgetProps {
  const state = resolveNowLessonState(schedule.today, now);
  return {
    weekLabel: schedule.weekLabel,
    todayLabel: schedule.todayLabel,
    badge: state.badge,
    title: state.title,
    meta: state.meta,
    place: state.place,
    remainingCount: state.remainingCount,
    updatedAt: schedule.updatedAt,
  };
}

export function buildHomeworkWidgetProps(now = new Date(), map?: HomeworkMap): HomeworkWidgetProps {
  const profile = getCachedProfile();
  const todayIso = toIsoDate(now);
  const schedule = buildWidgetProps(now);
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
    weekLabel: schedule.weekLabel,
    pendingCount,
    doneCount,
    lessonCount: subjectGroups.length,
    items: items.slice(0, 6),
    updatedAt: now.getTime(),
  };
}

export async function buildAllWidgetSnapshots(now = new Date()) {
  const map = await loadHomeworkMap();
  const schedule = buildWidgetProps(now);
  return {
    schedule,
    now: buildNowWidgetProps(schedule, now),
    homework: buildHomeworkWidgetProps(now, map),
  };
}