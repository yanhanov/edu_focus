import type { Weekday } from '@/features/schedule/lib/schedule';

export type ScheduleLessonFocus = {
  lessonId: string;
  weekday: Exclude<Weekday, 7>;
};

let pending: ScheduleLessonFocus | null = null;

export function requestScheduleLessonFocus(focus: ScheduleLessonFocus): void {
  pending = focus;
}

export function consumeScheduleLessonFocus(): ScheduleLessonFocus | null {
  const next = pending;
  pending = null;
  return next;
}