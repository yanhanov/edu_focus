import type { HomeworkWidgetProps, NowWidgetProps } from '@/widgets/widget-props-types';
import type { ScheduleWidgetProps } from '@/features/schedule/lib/schedule';

export type WidgetUpdater<T extends object> = {
  updateSnapshot: (props: T) => void;
  reload: () => void;
};

export type WidgetRegistry = {
  schedule: WidgetUpdater<ScheduleWidgetProps>;
  now: WidgetUpdater<NowWidgetProps>;
  homework: WidgetUpdater<HomeworkWidgetProps>;
};