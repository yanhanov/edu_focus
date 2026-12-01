import type { Lesson } from '@/features/schedule/data/schedule-11701126';
import { addDays, formatPlace, startOfDay, toIsoDate } from '@/features/schedule/lib/schedule';

export const FIRST_LESSON_LEAD_MINUTES = 10;
export const LESSON_REMINDER_HORIZON_DAYS = 14;
export const MAX_LESSON_REMINDERS = 40;
export const LESSON_REMINDER_PREFIX = 'lesson-reminder:';

export type LessonReminderKind = 'first' | 'break';

export type LessonReminder = {
  identifier: string;
  kind: LessonReminderKind;
  trigger: Date;
  lesson: Lesson;
  title: string;
  subtitle: string;
  body: string;
};

function uniqueStartSlots(lessons: Lesson[]): Lesson[] {
  const slots: Lesson[] = [];
  const seen = new Set<string>();
  for (const lesson of lessons) {
    if (seen.has(lesson.start)) {
      continue;
    }
    seen.add(lesson.start);
    slots.push(lesson);
  }
  return slots;
}

function atTimeOnDate(date: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const next = startOfDay(date);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

function reminderCopy(
  lesson: Lesson,
  kind: LessonReminderKind,
): { title: string; subtitle: string; body: string } {
  const place = formatPlace(lesson);
  if (kind === 'first') {
    return {
      title: lesson.subject,
      subtitle: 'Скоро',
      body: place
        ? `Через ${FIRST_LESSON_LEAD_MINUTES} мин · ${lesson.start} · ${place}`
        : `Через ${FIRST_LESSON_LEAD_MINUTES} мин · ${lesson.start}`,
    };
  }
  return {
    title: lesson.subject,
    subtitle: 'Перемена',
    body: place ? `Дальше ${lesson.start} · ${place}` : `Дальше ${lesson.start}`,
  };
}

function triggerForSlot(
  day: Date,
  lesson: Lesson,
  previous: Lesson | undefined,
): { kind: LessonReminderKind; trigger: Date } {
  const start = atTimeOnDate(day, lesson.start);
  if (!previous) {
    return {
      kind: 'first',
      trigger: new Date(start.getTime() - FIRST_LESSON_LEAD_MINUTES * 60_000),
    };
  }

  const previousEnd = atTimeOnDate(day, previous.end);
  if (previousEnd.getTime() < start.getTime()) {
    return { kind: 'break', trigger: previousEnd };
  }

  return {
    kind: 'break',
    trigger: new Date(start.getTime() - 60_000),
  };
}

export function buildLessonReminders(
  now: Date,
  lessonsForDate: (date: Date) => Lesson[],
): LessonReminder[] {
  const reminders: LessonReminder[] = [];

  for (let offset = 0; offset < LESSON_REMINDER_HORIZON_DAYS; offset += 1) {
    const day = addDays(now, offset);
    const dateIso = toIsoDate(day);
    const slots = uniqueStartSlots(lessonsForDate(day));

    for (let index = 0; index < slots.length; index += 1) {
      const lesson = slots[index]!;
      const previous = index > 0 ? slots[index - 1] : undefined;
      const { kind, trigger } = triggerForSlot(day, lesson, previous);
      if (trigger.getTime() <= now.getTime()) {
        continue;
      }

      reminders.push({
        identifier: `${LESSON_REMINDER_PREFIX}${dateIso}:${lesson.id}`,
        kind,
        trigger,
        lesson,
        ...reminderCopy(lesson, kind),
      });

      if (reminders.length >= MAX_LESSON_REMINDERS) {
        return reminders;
      }
    }
  }

  return reminders;
}
