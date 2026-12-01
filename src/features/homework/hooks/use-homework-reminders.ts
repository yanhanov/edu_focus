import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useProfileOptional } from '@/features/profile/hooks/use-profile';
import { subscribeHomework } from '@/features/homework/lib/homework';
import {
  syncHomeworkRemindersRuntime,
  syncNotificationsRuntime,
} from '@/features/notifications/lib/notifications-runtime';
import { getCachedProfile } from '@/features/profile/lib/profile';

export function useHomeworkReminders() {
  const profileContext = useProfileOptional();
  const profile = profileContext?.profile;
  const ready = profileContext?.ready ?? false;

  useEffect(() => {
    void configureOnce();
    const unsubscribe = subscribeHomework(() => {
      void syncHomeworkRemindersRuntime(getCachedProfile());
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncNotificationsRuntime(getCachedProfile());
      }
    });
    return () => {
      unsubscribe();
      appState.remove();
    };
  }, []);

  useEffect(() => {
    if (!ready || !profile) {
      return;
    }
    void syncNotificationsRuntime(profile);
  }, [ready, profile]);
}

let configured = false;
async function configureOnce() {
  if (configured) {
    return;
  }
  configured = true;
  const { configureNotificationsRuntime } = await import('@/features/notifications/lib/notifications-runtime');
  await configureNotificationsRuntime();
}
