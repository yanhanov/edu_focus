import { useEffect, useState } from 'react';

import type { ReadingProgress } from '@/features/materials/lib/reading-progress';
import {
  loadReadingState,
  loadReadingStates,
  subscribeReadingStates,
} from '@/features/materials/lib/reading-state';

export function useReadingStates(): Record<string, ReadingProgress> {
  const [states, setStates] = useState<Record<string, ReadingProgress>>({});

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      const next = await loadReadingStates();
      if (!cancelled) {
        setStates({ ...next });
      }
    };
    void refresh();
    const unsubscribe = subscribeReadingStates(() => {
      void refresh();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return states;
}

/** Reading state for one file; `loaded` distinguishes "none saved" from "loading". */
export function useReadingState(fileId: string): { state: ReadingProgress | null; loaded: boolean } {
  const [result, setResult] = useState<{ id: string; state: ReadingProgress | null }>({
    id: '',
    state: null,
  });

  useEffect(() => {
    if (!fileId) {
      return undefined;
    }
    let cancelled = false;
    const refresh = () => {
      void loadReadingState(fileId).then((state) => {
        if (!cancelled) {
          setResult({ id: fileId, state });
        }
      });
    };
    refresh();
    const unsubscribe = subscribeReadingStates(refresh);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [fileId]);

  return { state: result.id === fileId ? result.state : null, loaded: result.id === fileId };
}
