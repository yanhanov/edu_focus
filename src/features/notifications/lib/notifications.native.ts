import { Platform } from 'react-native';
import {
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications/build/NotificationChannelManager.types';
import {
  getExactAlarmPermissionsAsync,
  getPermissionsAsync,
  requestExactAlarmPermissionsAsync,
  requestPermissionsAsync,
} from 'expo-notifications/build/NotificationPermissions';
import { IosAuthorizationStatus } from 'expo-notifications/build/NotificationPermissions.types';
import {
  SchedulableTriggerInputTypes,
  type DateTriggerInput,
} from 'expo-notifications/build/Notifications.types';
import { setNotificationHandler } from 'expo-notifications/build/NotificationsHandler';
import { cancelScheduledNotificationAsync } from 'expo-notifications/build/cancelScheduledNotificationAsync';
import { dismissNotificationAsync } from 'expo-notifications/build/dismissNotificationAsync';
import { getAllScheduledNotificationsAsync } from 'expo-notifications/build/getAllScheduledNotificationsAsync';
import { getPresentedNotificationsAsync } from 'expo-notifications/build/getPresentedNotificationsAsync';
import { scheduleNotificationAsync } from 'expo-notifications/build/scheduleNotificationAsync';
import { setNotificationChannelAsync } from 'expo-notifications/build/setNotificationChannelAsync';

import { getGroup } from '@/features/schedule/data/groups';
import {
  findNextSubjectLesson,
  lessonSubjectKey,
} from '@/features/homework/lib/homework-subject';
import {
  homeworkCompletionStatus,
  isHomeworkContentEmpty,
  loadHomeworkMap,
} from '@/features/homework/lib/homework';
import {
  LESSON_REMINDER_PREFIX,
  buildLessonReminders,
} from '@/features/notifications/lib/lesson-reminders';
import {
  formatReminderTime,
  REMINDER_TIME_PRESETS,
  reminderTimeOptions,
} from '@/features/notifications/lib/notifications-config';
import { getCachedProfile, type NotificationSettings, type Profile } from '@/features/profile/lib/profile';
import {
  addDays,
  getLessonById,
  getLessonsForDate,
  startOfDay,
  toIsoDate,
  type Lesson,
} from '@/features/schedule/lib/schedule';

export { REMINDER_TIME_PRESETS, formatReminderTime, reminderTimeOptions };

const HOMEWORK_REMINDER_PREFIX = 'homework-reminder:';
const LEGACY_LESSON_LIVE_PREFIX = 'lesson-live:';
const ANDROID_HOMEWORK_CHANNEL = 'homework';
const ANDROID_LESSON_CHANNEL = 'lessons';
const ACCENT = '#1B6B4A';

export function configureNotifications() {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

function isPermissionGranted(
  status: Awaited<ReturnType<typeof getPermissionsAsync>>,
): boolean {
  const iosStatus = status.ios?.status;
  return (
    status.granted ||
    iosStatus === IosAuthorizationStatus.AUTHORIZED ||
    iosStatus === IosAuthorizationStatus.PROVISIONAL ||
    iosStatus === IosAuthorizationStatus.EPHEMERAL
  );
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  await ensureAndroidChannels();
  const current = await getPermissionsAsync();
  const status = isPermissionGranted(current)
    ? current
    : await requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });

  if (!isPermissionGranted(status)) {
    return false;
  }

  await ensureExactAlarms();
  return true;
}

async function ensureExactAlarms() {
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    const current = await getExactAlarmPermissionsAsync();
    if (current.granted || !current.canAskAgain) {
      return;
    }
    await requestExactAlarmPermissionsAsync();
  } catch (error) {
    console.warn('[notifications] exact alarm skipped:', error);
  }
}

function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function reminderDateForLesson(lessonDateIso: string, settings: NotificationSettings): Date {
  const reminder = startOfDay(addDays(parseIsoDate(lessonDateIso), -1));
  reminder.setHours(settings.hour, settings.minute, 0, 0);
  return reminder;
}

function homeworkPreview(entry: { text: string; photos: unknown[]; links: unknown[] }): string {
  const text = entry.text.trim();
  if (text) {
    return text.length > 80 ? `${text.slice(0, 77)}…` : text;
  }
  if (entry.photos.length > 0) {
    return `фото: ${entry.photos.length}`;
  }
  if (entry.links.length > 0) {
    return `ссылки: ${entry.links.length}`;
  }
  return '';
}

async function cancelByPrefix(prefix: string) {
  const scheduled = await getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => item.identifier.startsWith(prefix))
      .map((item) => cancelScheduledNotificationAsync(item.identifier)),
  );
}

async function dismissByPrefix(prefix: string) {
  const presented = await getPresentedNotificationsAsync();
  await Promise.all(
    presented
      .filter((item) => item.request.identifier.startsWith(prefix))
      .map((item) => dismissNotificationAsync(item.request.identifier)),
  );
}

async function ensureAndroidChannels() {
  if (Platform.OS !== 'android') {
    return;
  }
  await setNotificationChannelAsync(ANDROID_HOMEWORK_CHANNEL, {
    name: 'Домашние задания',
    importance: AndroidImportance.HIGH,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  });
  await setNotificationChannelAsync(ANDROID_LESSON_CHANNEL, {
    name: 'Пары',
    importance: AndroidImportance.HIGH,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  });
}

function androidChannel(channelId: string) {
  return Platform.OS === 'android' ? { channelId } : {};
}

function dateTrigger(date: Date, channelId: string): DateTriggerInput {
  return {
    type: SchedulableTriggerInputTypes.DATE,
    date,
    delivery: 'bestEffort',
    ...(Platform.OS === 'android' ? { channelId } : {}),
  };
}

export async function syncHomeworkReminders(profile: Profile = getCachedProfile()) {
  try {
    await cancelByPrefix(HOMEWORK_REMINDER_PREFIX);

    if (!profile.onboardingComplete || !profile.notifications.enabled) {
      return;
    }

    await ensureAndroidChannels();
    const permission = await getPermissionsAsync();
    if (!isPermissionGranted(permission)) {
      return;
    }

    const homeworkMap = await loadHomeworkMap();
    const lessons = getGroup(profile.groupId).lessons;
    const now = new Date();
    const todayIso = toIsoDate(now);
    const buckets = new Map<
      string,
      { targetIso: string; lesson: Lesson; previews: string[]; count: number }
    >();

    for (const entry of Object.values(homeworkMap)) {
      if (homeworkCompletionStatus(entry) !== 'todo') {
        continue;
      }
      if (isHomeworkContentEmpty(entry)) {
        continue;
      }
      const lesson = getLessonById(entry.lessonId, lessons);
      if (!lesson) {
        continue;
      }

      const target =
        entry.date > todayIso
          ? { iso: entry.date, lesson }
          : findNextSubjectLesson(entry.date, lesson, lessons, profile.subgroup);

      if (!target) {
        continue;
      }

      const triggerDate = reminderDateForLesson(target.iso, profile.notifications);
      if (triggerDate.getTime() <= now.getTime()) {
        continue;
      }

      const key = `${lessonSubjectKey(lesson)}:${target.iso}`;
      const bucket = buckets.get(key) ?? {
        targetIso: target.iso,
        lesson: target.lesson,
        previews: [],
        count: 0,
      };
      const preview = homeworkPreview(entry);
      if (preview) {
        bucket.previews.push(preview);
      }
      bucket.count += 1;
      buckets.set(key, bucket);
    }

    for (const [key, bucket] of buckets) {
      const triggerDate = reminderDateForLesson(bucket.targetIso, profile.notifications);
      const preview = bucket.previews[0] ?? '';
      const body =
        bucket.count > 1
          ? `Завтра ${bucket.lesson.start} · ${bucket.lesson.subject}: ${homeworkCountLabel(bucket.count)}`
          : preview
            ? `Завтра ${bucket.lesson.start} · ${bucket.lesson.subject}: ${preview}`
            : `Завтра ${bucket.lesson.start} · ${bucket.lesson.subject}`;

      await scheduleNotificationAsync({
        identifier: `${HOMEWORK_REMINDER_PREFIX}${key}`,
        content: {
          title: 'Напоминание о ДЗ',
          body,
          sound: true,
          color: ACCENT,
          data: { kind: 'homework' },
          ...androidChannel(ANDROID_HOMEWORK_CHANNEL),
        },
        trigger: dateTrigger(triggerDate, ANDROID_HOMEWORK_CHANNEL),
      });
    }
  } catch (error) {
    console.warn('[notifications] syncHomeworkReminders skipped:', error);
  }
}

function homeworkCountLabel(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return `${count} задание`;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return `${count} задания`;
  }
  return `${count} заданий`;
}

export async function syncLessonReminders(profile: Profile = getCachedProfile()) {
  try {
    await cancelByPrefix(LESSON_REMINDER_PREFIX);
    await cancelByPrefix(LEGACY_LESSON_LIVE_PREFIX);
    await dismissByPrefix(LEGACY_LESSON_LIVE_PREFIX);

    if (!profile.onboardingComplete || !profile.notifications.enabled) {
      return;
    }

    await ensureAndroidChannels();
    const permission = await getPermissionsAsync();
    if (!isPermissionGranted(permission)) {
      return;
    }

    const groupLessons = getGroup(profile.groupId).lessons;
    const reminders = buildLessonReminders(new Date(), (date) =>
      getLessonsForDate(date, groupLessons, profile.subgroup),
    );

    for (const reminder of reminders) {
      await scheduleNotificationAsync({
        identifier: reminder.identifier,
        content: {
          title: reminder.title,
          subtitle: reminder.subtitle,
          body: reminder.body,
          sound: true,
          color: ACCENT,
          data: { kind: 'lesson', lessonId: reminder.lesson.id },
          ...androidChannel(ANDROID_LESSON_CHANNEL),
        },
        trigger: dateTrigger(reminder.trigger, ANDROID_LESSON_CHANNEL),
      });
    }
  } catch (error) {
    console.warn('[notifications] syncLessonReminders skipped:', error);
  }
}

export async function syncLessonLiveNotifications(profile: Profile = getCachedProfile()) {
  await syncLessonReminders(profile);
}

export async function refreshLessonLiveNotification(
  _profile: Profile = getCachedProfile(),
  _now = new Date(),
) {}

export async function syncNotifications(profile: Profile = getCachedProfile()) {
  await syncHomeworkReminders(profile);
  await syncLessonReminders(profile);
}
