import { Appearance } from 'react-native';

import {
  groupHomeworkStatus,
  groupLessonsBySubject,
} from '@/features/homework/lib/homework-subject';
import { loadHomeworkMap, type HomeworkMap } from '@/features/homework/lib/homework';
import { getCachedProfile, resolveColorScheme } from '@/features/profile/lib/profile';
import { getGroup } from '@/features/schedule/data/groups';
import type { Lesson } from '@/features/schedule/data/schedule-11701126';
import {
  addDays,
  buildWidgetProps,
  getLessonsForDate,
  toIsoDate,
  toWidgetLesson,
  type ScheduleWidgetProps,
  type WidgetHomework,
} from '@/features/schedule/lib/schedule';
import type {
  HomeworkWidgetItem,
  HomeworkWidgetProps,
  NowWidgetProps,
  WidgetColorScheme,
} from '@/widgets/widget-props-types';
import { dayIsOver, resolveNowLessonState, uniqueTodoHomeworkCount } from '@/widgets/widget-lesson-state';

export type { HomeworkWidgetItem, HomeworkWidgetProps, NowWidgetProps } from '@/widgets/widget-props-types';

function resolveWidgetColorScheme(): WidgetColorScheme {
  return resolveColorScheme(getCachedProfile().theme, Appearance.getColorScheme());
}

function decorateDay(date: Date, lessons: Lesson[], map: HomeworkMap) {
  const iso = toIsoDate(date);
  const statusById = new Map<string, WidgetHomework>();
  for (const group of groupLessonsBySubject(lessons)) {
    const status = groupHomeworkStatus(iso, group.lessons, map);
    for (const lesson of group.lessons) {
      statusById.set(lesson.id, status);
    }
  }
  return lessons.map((lesson) => toWidgetLesson(lesson, statusById.get(lesson.id) ?? 'none'));
}

export function buildNowWidgetProps(
  schedule: ScheduleWidgetProps,
  now = new Date(),
): NowWidgetProps {
  const state = resolveNowLessonState(schedule.today, schedule.tomorrow, now);
  return {
    badge: state.badge,
    title: state.title,
    start: state.start,
    place: state.place,
    homework: state.homework,
    kind: state.kind,
    remainingCount: state.remainingCount,
    colorScheme: schedule.colorScheme,
    updatedAt: schedule.updatedAt,
  };
}

export function buildHomeworkWidgetProps(
  schedule: ScheduleWidgetProps,
  now = new Date(),
): HomeworkWidgetProps {
  const showTomorrow = dayIsOver(schedule.today, now) && schedule.tomorrow.length > 0;
  const lessons = showTomorrow ? schedule.tomorrow : schedule.today;
  const items: HomeworkWidgetItem[] = [];
  const seen = new Set<string>();
  for (const lesson of lessons) {
    if (lesson.homework !== 'todo' || seen.has(lesson.title)) {
      continue;
    }
    seen.add(lesson.title);
    items.push({
      subject: lesson.title,
      time: lesson.start,
      status: 'todo',
    });
  }

  return {
    dayLabel: showTomorrow ? 'Завтра' : 'Сегодня',
    pendingCount: uniqueTodoHomeworkCount(lessons),
    items: items.slice(0, 6),
    colorScheme: schedule.colorScheme,
    updatedAt: schedule.updatedAt,
  };
}

export async function buildAllWidgetSnapshots(now = new Date()) {
  const map = await loadHomeworkMap();
  const colorScheme = resolveWidgetColorScheme();
  const profile = getCachedProfile();
  const group = getGroup(profile.groupId);
  const tomorrow = addDays(now, 1);
  const base = buildWidgetProps(now);
  const schedule: ScheduleWidgetProps = {
    ...base,
    today: decorateDay(now, getLessonsForDate(now, group.lessons, profile.subgroup), map),
    tomorrow: decorateDay(tomorrow, getLessonsForDate(tomorrow, group.lessons, profile.subgroup), map),
    colorScheme,
  };
  return {
    schedule,
    now: buildNowWidgetProps(schedule, now),
    homework: buildHomeworkWidgetProps(schedule, now),
  };
}
