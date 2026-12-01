import type { WidgetHomework } from '@/features/schedule/lib/schedule';
import type { NowLessonKind } from '@/widgets/widget-lesson-state';

export type WidgetColorScheme = 'light' | 'dark';

export type NowWidgetProps = {
  badge: string;
  title: string;
  start: string;
  place: string;
  homework: WidgetHomework;
  kind: NowLessonKind;
  remainingCount: number;
  colorScheme: WidgetColorScheme;
  updatedAt: number;
};

export type HomeworkWidgetItem = {
  subject: string;
  time: string;
  status: 'todo' | 'done';
};

export type HomeworkWidgetProps = {
  dayLabel: string;
  pendingCount: number;
  items: HomeworkWidgetItem[];
  colorScheme: WidgetColorScheme;
  updatedAt: number;
};
