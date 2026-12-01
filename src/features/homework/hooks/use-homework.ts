import { useEffect, useState } from 'react';

import {
  loadHomeworkMap,
  subscribeHomework,
  type HomeworkMap,
} from '@/features/homework/lib/homework';
import { syncScheduleWidget } from '@/widgets/sync-schedule-widget';

export { homeworkSummary } from '@/features/homework/lib/homework';

export function useHomeworkMap(): HomeworkMap {
  const [map, setMap] = useState<HomeworkMap>({});

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      const next = await loadHomeworkMap();
      if (!cancelled) {
        setMap(next);
      }
    };

    void refresh();
    const unsubscribe = subscribeHomework(() => {
      void refresh();
      syncScheduleWidget();
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return map;
}