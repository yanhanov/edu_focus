import type { WidgetHomework, WidgetLesson } from '@/features/schedule/lib/schedule';

export type NowLessonKind = 'now' | 'upcoming' | 'break' | 'tomorrow' | 'empty';

export type NowLessonState = {
  kind: NowLessonKind;
  badge: string;
  title: string;
  start: string;
  meta: string;
  place: string;
  homework: WidgetHomework;
  highlight: boolean;
  remainingCount: number;
};

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function fromLesson(
  lesson: WidgetLesson,
  kind: NowLessonKind,
  badge: string,
  remainingCount: number,
): NowLessonState {
  return {
    kind,
    badge,
    title: lesson.title,
    start: lesson.start,
    meta: [lesson.place].filter(Boolean).join(''),
    place: lesson.place,
    homework: lesson.homework,
    highlight: kind === 'now',
    remainingCount,
  };
}

/**
 * One homework item per subject, even if that subject has several pairs today.
 * Widget components cannot import this — expo-widgets serializes only the function body.
 */
export function uniqueTodoHomeworkCount(lessons: WidgetLesson[]): number {
  let count = 0;
  for (let index = 0; index < lessons.length; index += 1) {
    const lesson = lessons[index]!;
    if (lesson.homework !== 'todo') {
      continue;
    }
    const first = lessons.findIndex(
      (other) => other.homework === 'todo' && other.title === lesson.title,
    );
    if (first === index) {
      count += 1;
    }
  }
  return count;
}

export function dayIsOver(lessons: WidgetLesson[], at = new Date()): boolean {
  if (lessons.length === 0) {
    return true;
  }
  const nowMinutes = at.getHours() * 60 + at.getMinutes();
  return lessons.every((lesson) => toMinutes(lesson.end) <= nowMinutes);
}

export function resolveNowLessonState(
  today: WidgetLesson[],
  tomorrow: WidgetLesson[] = [],
  at = new Date(),
): NowLessonState {
  const nowMinutes = at.getHours() * 60 + at.getMinutes();
  const current = today.find(
    (lesson) => toMinutes(lesson.start) <= nowMinutes && nowMinutes < toMinutes(lesson.end),
  );
  const next = today.find((lesson) => toMinutes(lesson.start) > nowMinutes);
  const remainingToday = today.filter((lesson) => toMinutes(lesson.end) > nowMinutes).length;

  if (current) {
    return fromLesson(current, 'now', 'Сейчас', remainingToday);
  }
  if (next) {
    const beforeFirst = today.length > 0 && nowMinutes < toMinutes(today[0]!.start);
    return fromLesson(next, beforeFirst ? 'upcoming' : 'break', beforeFirst ? 'Скоро' : 'Дальше', remainingToday);
  }
  if (tomorrow[0]) {
    return fromLesson(tomorrow[0], 'tomorrow', 'Завтра', tomorrow.length);
  }
  return {
    kind: 'empty',
    badge: today.length === 0 ? 'Сегодня' : 'Завтра',
    title: 'Пар нет',
    start: '',
    meta: '',
    place: '',
    homework: 'none',
    highlight: false,
    remainingCount: 0,
  };
}
