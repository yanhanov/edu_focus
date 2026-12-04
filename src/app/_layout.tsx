import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';

import { AnimatedSplashOverlay } from '@/shared/ui/animated-icon';
import { useHomeworkReminders } from '@/features/homework/hooks/use-homework-reminders';
import { ProfileProvider } from '@/features/profile/hooks/use-profile';
import { Colors } from '@/shared/theme/theme';
import { ensureWidgetsRegistered } from '@/widgets/widget-bootstrap';

ensureWidgetsRegistered();

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ProfileProvider>
      <ThemedRoot />
    </ProfileProvider>
  );
}

function ThemedRoot() {
  const colorScheme = useColorScheme();
  const canvas = colorScheme === 'dark' ? Colors.dark.background : Colors.light.background;
  useHomeworkReminders();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(canvas);
  }, [canvas]);

  const navigationTheme = colorScheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider
      value={{
        ...navigationTheme,
        colors: {
          ...navigationTheme.colors,
          background: canvas,
        },
      }}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(schedule)/lesson" />
        <Stack.Screen name="(schedule)/document" />
        <Stack.Screen name="(schedule)/add-activity" />
        <Stack.Screen name="(homework)/homework-entry" />
      </Stack>
    </ThemeProvider>
  );
}
