import { GROUPS, getGroup } from '@/features/schedule/data/groups';
import {
  WEEK_I_MONDAY,
  type Lesson,
  type WeekParity,
  type Weekday,
} from '@/features/schedule/data/schedule-11701126';
import { getPublicHoliday } from '@/features/calendar/lib/public-holidays';
import { getCachedProfile, type SubgroupPreference } from '@/features/profile/lib/profile';
import { getEffectiveSchedule } from '@/features/schedule/lib/schedule-overrides';

export type { Lesson, WeekParity, Weekday };

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  1: 'Понедельник',
  2: 'Вторник',
  3: 'Среда',
  4: 'Четверг',
  5: 'Пятница',
  6: 'Суббота',
  7: 'Воскресенье',
};

export const WEEKDAY_SHORT: Record<Weekday, string> = {
  1: 'Пн',
  2: 'Вт',
  3: 'Ср',
  4: 'Чт',
  5: 'Пт',
  6: 'Сб',
  7: 'Вс',
};

export const LESSON_TYPE_LABELS: Record<Lesson['type'], string> = {
  lecture: 'Лекция',
  practice: 'Практика',
  lab: 'Лабораторная',
  pe: 'Физкультура',
  meeting: 'Собрание',
  event: 'Мероприятие',
  exam: 'Экзамен',
  credit: 'Зачёт',
};

export function isActivityLesson(lesson: Pick<Lesson, 'type'>): boolean {
  return (
    lesson.type === 'meeting' ||
    lesson.type === 'event' ||
    lesson.type === 'exam' ||
    lesson.type === 'credit'
  );
}

export const STUDY_WEEKDAYS: Exclude<Weekday, 7>[] = [1, 2, 3, 4, 5, 6];

export type NowStatus =
  | { kind: 'now'; lesson: Lesson }
  | { kind: 'break'; next: Lesson }
  | { kind: 'upcoming'; next: Lesson }
  | { kind: 'done' }
  | { kind: 'empty' };

export type WidgetHomework = 'none' | 'todo' | 'done';

export type WidgetLesson = {
  start: string;
  end: string;
  title: string;
  place: string;
  homework: WidgetHomework;
};

export type ScheduleWidgetProps = {
  weekLabel: string;
  todayLabel: string;
  tomorrowLabel: string;
  todayWeekday: string;
  tomorrowWeekday: string;
  today: WidgetLesson[];
  tomorrow: WidgetLesson[];
  colorScheme: 'light' | 'dark';
  updatedAt: number;
};

export function getWeekday(date: Date): Weekday {
  const jsDay = date.getDay();
  return (jsDay === 0 ? 7 : jsDay) as Weekday;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const next = startOfDay(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
  });
}

function getWeekIAnchorIso(): string {
  const profile = getCachedProfile();
  return getEffectiveSchedule(profile.groupId).weekIMonday || WEEK_I_MONDAY;
}

export function getWeekParity(date: Date): WeekParity {
  const [year, month, day] = getWeekIAnchorIso().split('-').map(Number);
  const anchor = startOfDay(new Date(year, month - 1, day));
  const monday = startOfWeekMonday(date);
  const diffDays = Math.round((monday.getTime() - anchor.getTime()) / 86_400_000);
  const weeks = Math.floor(diffDays / 7);
  return mod(weeks, 2) === 0 ? 1 : 2;
}

export function weekParityLabel(parity: WeekParity): string {
  return parity === 1 ? 'I неделя' : 'II неделя';
}

export function minutesFromMidnight(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function currentMinutes(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function isLessonOnDate(lesson: Lesson, date: Date): boolean {
  if (lesson.weekday !== getWeekday(date)) {
    return false;
  }
  if (lesson.dates && !lesson.dates.includes(toIsoDate(date))) {
    return false;
  }
  if (lesson.weeks !== 'always' && lesson.weeks !== getWeekParity(date)) {
    return false;
  }
  return true;
}

export function matchesSubgroup(lesson: Lesson, subgroup: SubgroupPreference): boolean {
  if (subgroup == null) {
    return true;
  }
  if (lesson.subgroup == null) {
    return true;
  }
  return lesson.subgroup === subgroup;
}

export function getLessonById(id: string, lessons?: readonly Lesson[]): Lesson | undefined {
  if (lessons) {
    return lessons.find((lesson) => lesson.id === id);
  }
  for (const group of GROUPS) {
    const found = group.lessons.find((lesson) => lesson.id === id);
    if (found) {
      return found;
    }
  }
  return undefined;
}

export function dateForWeekday(today: Date, weekday: Exclude<Weekday, 7>): Date {
  const todayWeekday = getWeekday(today);
  if (todayWeekday === 7) {
    return addDays(today, weekday);
  }
  return addDays(today, weekday - todayWeekday);
}

export function getPublicHolidayOnDate(date: Date) {
  return getPublicHoliday(toIsoDate(date));
}

export function describeNowStatus(
  status: NowStatus,
  weekday: Weekday,
  holidayName?: string,
): { title: string; detail: string } {
  if (status.kind === 'now') {
    return {
      title: 'Сейчас',
      detail: `${status.lesson.start}–${status.lesson.end} · ${status.lesson.subject}`,
    };
  }
  if (status.kind === 'upcoming') {
    return {
      title: 'Скоро',
      detail: `${status.next.start} · ${status.next.subject}`,
    };
  }
  if (status.kind === 'break') {
    return {
      title: 'Перемена',
      detail: `Дальше ${status.next.start} · ${status.next.subject}`,
    };
  }
  if (status.kind === 'done') {
    return {
      title: 'Пары закончились',
      detail: 'Сегодня занятий больше нет',
    };
  }
  if (holidayName) {
    return {
      title: 'Государственный праздник',
      detail: holidayName,
    };
  }
  return {
    title: 'Сейчас пар нет',
    detail: weekday === 7 ? 'Воскресенье — выходной' : 'Сегодня занятий нет',
  };
}

export function getLessonsForDate(
  date: Date,
  lessons?: readonly Lesson[],
  subgroup?: SubgroupPreference
): Lesson[] {
  const profile = getCachedProfile();
  if (profile.holidayRegion !== 'none' && getPublicHoliday(toIsoDate(date))) {
    return [];
  }
  const source = lessons ?? getGroup(profile.groupId).lessons;
  const selectedSubgroup = subgroup === undefined ? profile.subgroup : subgroup;
  return source
    .filter((lesson) => isLessonOnDate(lesson, date) && matchesSubgroup(lesson, selectedSubgroup))
    .sort((a, b) => {
      const timeDiff = minutesFromMidnight(a.start) - minutesFromMidnight(b.start);
      if (timeDiff !== 0) {
        return timeDiff;
      }
      return (a.subgroup ?? 0) - (b.subgroup ?? 0);
    });
}

export function getNowStatus(lessons: Lesson[], now: Date): NowStatus {
  if (lessons.length === 0) {
    return { kind: 'empty' };
  }

  const nowMinutes = currentMinutes(now);
  const current = lessons.find(
    (lesson) =>
      minutesFromMidnight(lesson.start) <= nowMinutes &&
      nowMinutes < minutesFromMidnight(lesson.end)
  );
  if (current) {
    return { kind: 'now', lesson: current };
  }

  const next = lessons.find((lesson) => minutesFromMidnight(lesson.start) > nowMinutes);
  if (!next) {
    return { kind: 'done' };
  }

  const firstStart = minutesFromMidnight(lessons[0].start);
  if (nowMinutes < firstStart) {
    return { kind: 'upcoming', next };
  }

  return { kind: 'break', next };
}

export function formatPlace(lesson: Pick<Lesson, 'room' | 'building'>): string {
  if (lesson.room && lesson.building) {
    return `ауд. ${lesson.room} к. ${lesson.building}`;
  }
  if (lesson.room) {
    return `ауд. ${lesson.room}`;
  }
  if (lesson.building) {
    return `к. ${lesson.building}`;
  }
  return '';
}

export function formatLessonTitle(lesson: Lesson): string {
  const type = LESSON_TYPE_LABELS[lesson.type];
  if (lesson.type === 'pe') {
    return lesson.subject;
  }
  if (isActivityLesson(lesson)) {
    return `${lesson.subject} · ${type}`;
  }
  return `${lesson.subject} · ${type}`;
}

export function toWidgetLesson(lesson: Lesson, homework: WidgetHomework = 'none'): WidgetLesson {
  return {
    start: lesson.start,
    end: lesson.end,
    title: lesson.subject,
    place: formatPlace(lesson),
    homework,
  };
}

export function buildWidgetProps(now = new Date()): ScheduleWidgetProps {
  const profile = getCachedProfile();
  const group = getGroup(profile.groupId);
  const tomorrow = addDays(now, 1);
  const todayLessons = getLessonsForDate(now, group.lessons, profile.subgroup);
  const tomorrowLessons = getLessonsForDate(tomorrow, group.lessons, profile.subgroup);
  const subgroupLabel = profile.subgroup ? ` · пг ${profile.subgroup}` : '';

  return {
    weekLabel: `${group.id}${subgroupLabel} · ${weekParityLabel(getWeekParity(now))}`,
    todayLabel: `${WEEKDAY_SHORT[getWeekday(now)]}, ${formatDate(now)}`,
    tomorrowLabel: `Завтра · ${WEEKDAY_SHORT[getWeekday(tomorrow)]}`,
    todayWeekday: WEEKDAY_SHORT[getWeekday(now)],
    tomorrowWeekday: WEEKDAY_SHORT[getWeekday(tomorrow)],
    today: todayLessons.map((lesson) => toWidgetLesson(lesson)),
    tomorrow: tomorrowLessons.map((lesson) => toWidgetLesson(lesson)),
    colorScheme: 'light',
    updatedAt: now.getTime(),
  };
}

function startOfWeekMonday(date: Date): Date {
  const weekday = getWeekday(date);
  return addDays(date, 1 - weekday);
}

function mod(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}
