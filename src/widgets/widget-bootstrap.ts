/* Widget files call createWidget() at load time and need the native ExpoWidgets module. */
/* eslint-disable @typescript-eslint/no-require-imports */
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

import type { WidgetRegistry } from '@/widgets/widget-registry.types';

function hasWidgetsNativeModule(): boolean {
  if (Platform.OS === 'web') {
    return false;
  }
  return requireOptionalNativeModule('ExpoWidgets') != null;
}

/** Loads widget registries only when the native ExpoWidgets module is present. */
export function ensureWidgetsRegistered(): void {
  if (!hasWidgetsNativeModule()) {
    return;
  }
  if (Platform.OS === 'android') {
    require('@/widgets/widget-registry.android');
    return;
  }
  if (Platform.OS === 'ios') {
    require('@/widgets/widget-registry.ios');
  }
}

export function getWidgetUpdaters(): WidgetRegistry | null {
  if (!hasWidgetsNativeModule()) {
    return null;
  }
  if (Platform.OS === 'android') {
    return require('@/widgets/widget-registry.android').widgetUpdaters as WidgetRegistry;
  }
  if (Platform.OS === 'ios') {
    return require('@/widgets/widget-registry.ios').widgetUpdaters as WidgetRegistry;
  }
  return null;
}