import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

import { buildAllWidgetSnapshots } from '@/features/widgets/build-widget-props';
import { widgetUpdaters } from '@/widgets/widget-registry';

let warnedMissingNative = false;

function widgetsNativeEnabled(): boolean {
  if (Platform.OS === 'web') {
    return false;
  }
  return requireOptionalNativeModule('ExpoWidgets') != null;
}

function warnMissingNative() {
  if (warnedMissingNative || !__DEV__) {
    return;
  }
  warnedMissingNative = true;
  console.warn(
    '[widgets] Нативный модуль ExpoWidgets недоступен. Виджеты работают только в dev/production-сборке после prebuild (не в Expo Go). Пересобери: npx expo run:ios',
  );
}

export function syncScheduleWidget(now = new Date()) {
  if (Platform.OS === 'web') {
    return;
  }

  if (!widgetsNativeEnabled()) {
    warnMissingNative();
    return;
  }

  const updaters = widgetUpdaters;
  if (!updaters) {
    return;
  }

  void buildAllWidgetSnapshots(now)
    .then((snapshots) => {
      updaters.schedule.updateSnapshot(snapshots.schedule);
      updaters.schedule.reload();
      updaters.now.updateSnapshot(snapshots.now);
      updaters.now.reload();
      updaters.homework.updateSnapshot(snapshots.homework);
      updaters.homework.reload();
    })
    .catch((error) => {
      if (__DEV__) {
        console.warn('[widgets] Не удалось обновить виджеты:', error);
      }
    });
}