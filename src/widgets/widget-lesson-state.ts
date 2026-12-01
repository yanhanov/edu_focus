import type { WidgetLesson } from '@/features/schedule/lib/schedule';

export type NowLessonState = {
  badge: string;
  title: string;
  meta: string;
  place: string;
  highlight: boolean;
  remainingCount: number;
};

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function resolveNowLessonState(today: WidgetLesson[], at = new Date()): NowLessonState {
  const nowMinutes = at.getHours() * 60 + at.getMinutes();
  const current = today.find(
    (lesson) => toMinutes(lesson.start) <= nowMinutes && nowMinutes < toMinutes(lesson.end),
  );
  const next = today.find((lesson) => toMinutes(lesson.start) > nowMinutes);
  const remainingCount = today.filter((lesson) => toMinutes(lesson.end) > nowMinutes).length;

  if (current) {
    return {
      badge: 'Сейчас',
      title: current.title,
      meta: `${current.start}–${current.end}`,
      place: current.place,
      highlight: true,
      remainingCount,
    };
  }
  if (next) {
    const beforeFirst = today.length > 0 && nowMinutes < toMinutes(today[0]!.start);
    return {
      badge: beforeFirst ? 'Скоро' : 'Дальше',
      title: next.title,
      meta: beforeFirst ? `в ${next.start}` : `с ${next.start}`,
      place: next.place,
      highlight: false,
      remainingCount,
    };
  }
  return {
    badge: 'Сегодня',
    title: today.length === 0 ? 'Пар нет' : 'Свободно',
    meta: today.length === 0 ? 'Занятий нет' : 'Пары закончились',
    place: '',
    highlight: false,
    remainingCount: 0,
  };
}