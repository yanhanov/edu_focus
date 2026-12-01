import type { WidgetLesson } from '@/features/schedule/lib/schedule';

export type NowLessonKind = 'now' | 'upcoming' | 'break' | 'done' | 'empty';

export type NowLessonState = {
  kind: NowLessonKind;
  badge: string;
  title: string;
  meta: string;
  place: string;
  highlight: boolean;
  remainingCount: number;
};

export type LessonPhase = 'past' | 'now' | 'upcoming';

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function joinMeta(range: string, place: string): string {
  return [range, place].filter(Boolean).join(' · ');
}

export function pairsLabel(count: number): string {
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

export function lessonPhase(start: string, end: string, at = new Date()): LessonPhase {
  const nowMinutes = at.getHours() * 60 + at.getMinutes();
  const startMinutes = toMinutes(start);
  const endMinutes = toMinutes(end);
  if (endMinutes <= nowMinutes) {
    return 'past';
  }
  if (startMinutes <= nowMinutes) {
    return 'now';
  }
  return 'upcoming';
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
      kind: 'now',
      badge: 'Идёт пара',
      title: current.title,
      meta: joinMeta(`${current.start}–${current.end}`, current.place),
      place: current.place,
      highlight: true,
      remainingCount,
    };
  }
  if (next) {
    const beforeFirst = today.length > 0 && nowMinutes < toMinutes(today[0]!.start);
    return {
      kind: beforeFirst ? 'upcoming' : 'break',
      badge: beforeFirst ? 'Скоро' : 'Перемена',
      title: next.title,
      meta: joinMeta(`${next.start}–${next.end}`, next.place),
      place: next.place,
      highlight: false,
      remainingCount,
    };
  }
  if (today.length === 0) {
    return {
      kind: 'empty',
      badge: 'Свободно',
      title: 'Пар нет',
      meta: '',
      place: '',
      highlight: false,
      remainingCount: 0,
    };
  }
  return {
    kind: 'done',
    badge: 'День завершён',
    title: 'Свободно',
    meta: 'Пары закончились',
    place: '',
    highlight: false,
    remainingCount: 0,
  };
}
