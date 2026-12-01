import HomeworkWidget from '@/widgets/HomeworkWidget';
import NowWidget from '@/widgets/NowWidget';
import ScheduleWidget from '@/widgets/ScheduleWidget';
import type { WidgetRegistry } from '@/widgets/widget-registry.types';

export const widgetUpdaters: WidgetRegistry = {
  schedule: ScheduleWidget,
  now: NowWidget,
  homework: HomeworkWidget,
} as const;