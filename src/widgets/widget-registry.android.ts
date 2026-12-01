import HomeworkWidget from '@/widgets/HomeworkWidget.android';
import NowWidget from '@/widgets/NowWidget.android';
import ScheduleWidget from '@/widgets/ScheduleWidget.android';
import type { WidgetRegistry } from '@/widgets/widget-registry.types';

export const widgetUpdaters: WidgetRegistry = {
  schedule: ScheduleWidget,
  now: NowWidget,
  homework: HomeworkWidget,
} as const;