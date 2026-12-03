import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/shared/ui/app-icon";
import {
  AccentPalettePicker,
  GroupPicker,
  HolidayRegionPicker,
  NotificationPicker,
  ProfileSection,
  SubgroupPicker,
  ThemePicker,
} from "@/features/profile/components/profile-fields";
import { ScheduleUpdateSection } from "@/features/profile/components/schedule-update-section";
import { ThemedText } from "@/shared/ui/themed-text";
import { ThemedView } from "@/shared/ui/themed-view";
import { ElevatedSurface, surfaceHairline } from "@/shared/ui/elevated-surface";
import { ACCENT_PALETTES } from "@/shared/theme/accent-palettes";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/shared/theme/theme";
import { useColorScheme } from "@/shared/hooks/use-color-scheme";
import { useProfile } from "@/features/profile/hooks/use-profile";
import { useTheme } from "@/shared/hooks/use-theme";
import { formatReminderTime } from "@/features/notifications/lib/notifications-config";
import { ensureNotificationPermissionsRuntime } from "@/features/notifications/lib/notifications-runtime";
import {
  HOLIDAY_REGION_LABELS,
  type ThemePreference,
} from "@/features/profile/lib/profile";

const THEME_LABELS: Record<ThemePreference, string> = {
  system: "Системная",
  light: "Светлая",
  dark: "Тёмная",
};

export default function ProfileScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const insets = useSafeAreaInsets();
  const {
    profile,
    group,
    setGroupId,
    setSubgroup,
    setTheme,
    setAccentPalette,
    setHolidayRegion,
    setNotifications,
  } = useProfile();

  const subgroupLabel =
    profile.subgroup === 1
      ? "Подгруппа 1"
      : profile.subgroup === 2
        ? "Подгруппа 2"
        : "Вся группа";
  const notifyLabel = profile.notifications.enabled
    ? `ДЗ в ${formatReminderTime(profile.notifications)}`
    : "Уведомления выкл.";

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.four,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
          },
        ]}
      >
        <ThemedView style={styles.header}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.headerEyebrow}>
            НАСТРОЙКИ
          </ThemedText>
          <ThemedText style={styles.screenTitle}>Профиль</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Расписание, напоминания и оформление
          </ThemedText>
        </ThemedView>

        <ElevatedSurface hairline={hairline} style={styles.summary}>
          <ThemedView style={styles.summaryTop}>
            <ThemedView style={[styles.summaryIcon, { backgroundColor: theme.accentSoft }]}>
              <AppIcon
                ios="person.crop.circle.fill"
                android="account_circle"
                color={theme.accent}
                size={28}
              />
            </ThemedView>
            <ThemedView style={styles.summaryCopy}>
              <ThemedText style={styles.summaryTitle}>{group.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                {group.specialty}
              </ThemedText>
            </ThemedView>
          </ThemedView>
          <ThemedView style={styles.summaryPills}>
            <SummaryPill label={subgroupLabel} hairline={hairline} />
            <SummaryPill label={HOLIDAY_REGION_LABELS[profile.holidayRegion]} hairline={hairline} />
            <SummaryPill label={THEME_LABELS[profile.theme]} hairline={hairline} />
            <SummaryPill
              label={ACCENT_PALETTES[profile.accentPalette].label}
              hairline={hairline}
              accent
            />
            <SummaryPill label={notifyLabel} hairline={hairline} accent={profile.notifications.enabled} />
          </ThemedView>
        </ElevatedSurface>

        <ElevatedSurface hairline={hairline} style={styles.sectionCard}>
          <ProfileSection
            title="Учёба"
            subtitle="Группа и подгруппа — лабораторные другой подгруппы скрываются"
          >
            <GroupPicker hideTitle groupId={profile.groupId} onSelect={setGroupId} />
            <SubgroupPicker hideTitle subgroup={profile.subgroup} onSelect={setSubgroup} />
            <HolidayRegionPicker hideTitle region={profile.holidayRegion} onSelect={setHolidayRegion} />
          </ProfileSection>
        </ElevatedSurface>

        <ElevatedSurface hairline={hairline} style={styles.sectionCard}>
          <ScheduleUpdateSection groupId={profile.groupId} />
        </ElevatedSurface>

        <ElevatedSurface hairline={hairline} style={styles.sectionCard}>
          <ProfileSection
            title="Уведомления"
            subtitle="ДЗ — вечером перед парой. Первая пара — за 10 минут, дальше — на перемене"
          >
            <NotificationPicker
              hideTitle
              settings={profile.notifications}
              onChange={(notifications) => {
                void (async () => {
                  if (notifications.enabled) {
                    await ensureNotificationPermissionsRuntime();
                  }
                  setNotifications(notifications);
                })();
              }}
            />
          </ProfileSection>
        </ElevatedSurface>

        <ElevatedSurface hairline={hairline} style={styles.sectionCard}>
          <ProfileSection title="Оформление" subtitle="Светлый или тёмный режим и акцентный цвет">
            <ThemePicker hideTitle theme={profile.theme} onSelect={setTheme} />
            <AccentPalettePicker hideTitle palette={profile.accentPalette} onSelect={setAccentPalette} />
          </ProfileSection>
        </ElevatedSurface>
      </ScrollView>
    </ThemedView>
  );
}

function SummaryPill({
  label,
  accent,
  hairline,
}: {
  label: string;
  accent?: boolean;
  hairline: string;
}) {
  const theme = useTheme();
  return (
    <ThemedView
      style={[
        styles.pill,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: hairline,
        },
      ]}
    >
      <ThemedText
        type="smallBold"
        style={accent ? { color: theme.accent } : undefined}
        numberOfLines={1}
      >
        {label}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    maxWidth: MaxContentWidth,
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  header: {
    gap: Spacing.one + 2,
  },
  headerEyebrow: {
    letterSpacing: 0.2,
    fontSize: 12,
    fontWeight: "600",
  },
  screenTitle: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  summary: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  summaryTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.three,
    backgroundColor: "transparent",
  },
  summaryIcon: {
    width: 52,
    height: 52,
    borderRadius: Spacing.three + 4,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryCopy: {
    flex: 1,
    gap: Spacing.half,
    backgroundColor: "transparent",
  },
  summaryTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  summaryPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.two,
    backgroundColor: "transparent",
  },
  pill: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: Spacing.half + 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: "100%",
  },
  sectionCard: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
});