import { Box, Column, Row, Text } from "@expo/ui/jetpack-compose";
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
  paddingAll,
  width,
} from "@expo/ui/jetpack-compose/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

import type {
  ScheduleWidgetProps,
  WidgetLesson,
} from "@/features/schedule/lib/schedule";

const ScheduleWidget = (
  props: ScheduleWidgetProps,
  environment: WidgetEnvironment,
) => {
  "widget";
  const themes = JSON.parse(
    '{"light":{"accent":"#1B6B4A","accentSoft":"#D8EFE4","text":"#000000","textSecondary":"#60646C","surface":"#FFFFFF","rail":"#E0E1E6"},"dark":{"accent":"#7DDBB3","accentSoft":"#1A3329","text":"#FFFFFF","textSecondary":"#B0B4BA","surface":"#000000","rail":"#2E3135"}}',
  );
  const scheme =
    (environment?.colorScheme ?? props.colorScheme) === "dark"
      ? "dark"
      : "light";
  const colors = themes[scheme];
  const at = new Date();
  const nowMinutes = at.getHours() * 60 + at.getMinutes();
  const pad = 8;
  const rowGap = 4;
  const limit = 7;

  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const todayOver =
    props.today.length === 0 ||
    props.today.every((lesson) => toMinutes(lesson.end) <= nowMinutes);
  const showTomorrow = todayOver && props.tomorrow.length > 0;
  const live = !showTomorrow;
  const lessons = showTomorrow ? props.tomorrow : props.today;
  const dayTitle = showTomorrow ? "ЗАВТРА" : "СЕГОДНЯ";
  const weekday = showTomorrow ? props.tomorrowWeekday : props.todayWeekday;
  let pending = 0;
  for (let index = 0; index < lessons.length; index += 1) {
    const lesson = lessons[index];
    if (lesson.homework !== "todo") {
      continue;
    }
    const first = lessons.findIndex(
      (other) => other.homework === "todo" && other.title === lesson.title,
    );
    if (first === index) {
      pending += 1;
    }
  }

  const visible = (() => {
    if (lessons.length <= limit) {
      return lessons;
    }
    if (!live) {
      return lessons.slice(0, limit);
    }
    const firstOpen = lessons.findIndex(
      (lesson) => toMinutes(lesson.end) > nowMinutes,
    );
    const start = firstOpen < 0 ? 0 : firstOpen;
    return lessons.slice(start, start + limit);
  })();

  const chip = (label: string) => (
    <Text
      color={colors.accent}
      modifiers={[
        background(colors.accentSoft),
        cornerRadius(8),
        padding(6, 2, 6, 2),
      ]}
      style={{ fontSize: 10, fontWeight: "700" }}
    >
      {label}
    </Text>
  );

  const lessonRow = (lesson: WidgetLesson) => {
    const start = toMinutes(lesson.start);
    const end = toMinutes(lesson.end);
    const phase = !live
      ? "upcoming"
      : end <= nowMinutes
        ? "past"
        : start <= nowMinutes
          ? "now"
          : "upcoming";
    const rail = phase === "now" ? colors.accent : colors.rail;
    const timeColor =
      phase === "now"
        ? colors.accent
        : phase === "past"
          ? colors.textSecondary
          : colors.text;
    const nameColor = phase === "past" ? colors.textSecondary : colors.text;
    return (
      <Row
        key={`${lesson.start}-${lesson.title}`}
        verticalAlignment="center"
        modifiers={[fillMaxWidth()]}
      >
        <Box
          modifiers={[width(3), height(20), background(rail), cornerRadius(2)]}
        />
        <Text
          color={timeColor}
          maxLines={1}
          modifiers={[width(44), padding(8, 0, 0, 0)]}
          style={{ fontSize: 12, fontWeight: "600", fontFamily: "monospace" }}
        >
          {lesson.start}
        </Text>
        <Text
          color={nameColor}
          maxLines={1}
          overflow="ellipsis"
          modifiers={[fillMaxWidth(), padding(8, 0, 8, 0)]}
          style={{ fontSize: 13, fontWeight: phase === "now" ? "700" : "500" }}
        >
          {lesson.title}
        </Text>
        {lesson.homework === "todo" ? chip("ДЗ") : null}
      </Row>
    );
  };

  return (
    <Column
      verticalArrangement={{ spacedBy: 4 }}
      modifiers={[fillMaxSize(), background(colors.surface), paddingAll(pad)]}
    >
      <Row verticalAlignment="center" modifiers={[fillMaxWidth()]}>
        <Text
          color={colors.accent}
          style={{ fontSize: 11, fontWeight: "700", letterSpacing: 0.8 }}
        >
          {dayTitle}
        </Text>
        <Text
          color={colors.textSecondary}
          modifiers={[padding(8, 0, 0, 0)]}
          style={{ fontSize: 11, fontWeight: "500" }}
        >
          {weekday}
        </Text>
        {pending > 0 ? (
          <Row modifiers={[fillMaxWidth()]} horizontalArrangement="end">
            {chip(`${pending} ДЗ`)}
          </Row>
        ) : null}
      </Row>

      {visible.length === 0 ? (
        <Text color={colors.text} style={{ fontSize: 15, fontWeight: "600" }}>
          Пар нет
        </Text>
      ) : (
        <Column verticalArrangement={{ spacedBy: rowGap }}>
          {visible.map(lessonRow)}
        </Column>
      )}
    </Column>
  );
};

export default createWidget<ScheduleWidgetProps>(
  "ScheduleWidget",
  ScheduleWidget,
  {
    weekLabel: "I неделя",
    todayLabel: "Пн, 1 ноября",
    tomorrowLabel: "Завтра",
    todayWeekday: "Пн",
    tomorrowWeekday: "Вт",
    today: [],
    tomorrow: [],
    colorScheme: "light",
    updatedAt: 0,
  },
);
