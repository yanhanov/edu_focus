import type { NowLessonKind } from '@/widgets/widget-lesson-state';

export type WidgetColorScheme = 'light' | 'dark';

export type NowWidgetProps = {
  todayLabel: string;
  kind: NowLessonKind;
  badge: string;
  title: string;
  meta: string;
  place: string;
  remainingCount: number;
  colorScheme: WidgetColorScheme;
  updatedAt: number;
};

export type HomeworkWidgetItem = {
  subject: string;
  time: string;
  status: 'todo' | 'done';
  preview: string;
};

export type HomeworkWidgetProps = {
  todayLabel: string;
  pendingCount: number;
  doneCount: number;
  lessonCount: number;
  items: HomeworkWidgetItem[];
  colorScheme: WidgetColorScheme;
  updatedAt: number;
};
