export type NowWidgetProps = {
  weekLabel: string;
  todayLabel: string;
  badge: string;
  title: string;
  meta: string;
  place: string;
  remainingCount: number;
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
  weekLabel: string;
  pendingCount: number;
  doneCount: number;
  lessonCount: number;
  items: HomeworkWidgetItem[];
  updatedAt: number;
};