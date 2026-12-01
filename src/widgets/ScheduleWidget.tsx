import { HStack, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  layoutPriority,
  lineLimit,
  monospacedDigit,
  opacity,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { ScheduleWidgetProps, WidgetLesson } from '@/features/schedule/lib/schedule';

const ScheduleWidget = (props: ScheduleWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const themes = JSON.parse(
    '{"light":{"accent":"#1B6B4A","text":"#000000","textSecondary":"#60646C","surface":"#FFFFFF"},"dark":{"accent":"#7DDBB3","text":"#FFFFFF","textSecondary":"#B0B4BA","surface":"#000000"}}',
  );
  const family = environment.widgetFamily;
  const accessory =
    family === 'accessoryInline' ||
    family === 'accessoryRectangular' ||
    environment.widgetRenderingMode === 'vibrant' ||
    environment.widgetRenderingMode === 'accented';
  const scheme = (environment.colorScheme ?? props.colorScheme) === 'dark' ? 'dark' : 'light';
  const colors = themes[scheme];
  const at =
    environment.date instanceof Date
      ? environment.date
      : new Date();
  const nowMinutes = at.getHours() * 60 + at.getMinutes();

  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const phaseOf = (lesson: WidgetLesson) => {
    const start = toMinutes(lesson.start);
    const end = toMinutes(lesson.end);
    if (end <= nowMinutes) {
      return 'past';
    }
    if (start <= nowMinutes) {
      return 'now';
    }
    return 'upcoming';
  };

  const windowed = (lessons: WidgetLesson[], limit: number) => {
    if (lessons.length <= limit) {
      return lessons;
    }
    const focus = lessons.findIndex((lesson) => toMinutes(lesson.end) > nowMinutes);
    if (focus < 0) {
      return lessons.slice(-limit);
    }
    const withPast = focus > 0 ? 1 : 0;
    const start = Math.max(0, Math.min(focus - withPast, lessons.length - limit));
    return lessons.slice(start, start + limit);
  };

  const featured = (() => {
    const current = props.today.find(
      (lesson) => toMinutes(lesson.start) <= nowMinutes && nowMinutes < toMinutes(lesson.end),
    );
    if (current) {
      return { badge: 'Идёт пара', title: current.title, meta: `${current.start}–${current.end}` };
    }
    const next = props.today.find((lesson) => toMinutes(lesson.start) > nowMinutes);
    if (next) {
      const beforeFirst = props.today.length > 0 && nowMinutes < toMinutes(props.today[0]!.start);
      return {
        badge: beforeFirst ? 'Скоро' : 'Перемена',
        title: next.title,
        meta: `${next.start}–${next.end}`,
      };
    }
    return {
      badge: props.today.length === 0 ? 'Свободно' : 'День завершён',
      title: props.today.length === 0 ? 'Пар нет' : 'Свободно',
      meta: props.today.length === 0 ? 'Занятий нет' : 'Пары закончились',
    };
  })();

  const primary = accessory ? { type: 'hierarchical', style: 'primary' } : colors.accent;
  const titleColor = accessory ? { type: 'hierarchical', style: 'primary' } : colors.text;
  const secondary = accessory ? { type: 'hierarchical', style: 'secondary' } : colors.textSecondary;

  if (family === 'accessoryInline') {
    return (
      <Text modifiers={[font({ size: 12 }), foregroundStyle(secondary), widgetURL('edufocus://schedule')]}>
        {`${featured.badge}: ${featured.title}`}
      </Text>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2} modifiers={[widgetURL('edufocus://schedule')]}>
        <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(primary)]}>{featured.badge}</Text>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(titleColor), lineLimit(1)]}>
          {featured.title}
        </Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(secondary)]}>{featured.meta}</Text>
      </VStack>
    );
  }

  const lessonRow = (lesson: WidgetLesson) => {
    const phase = phaseOf(lesson);
    const timeColor = phase === 'now' ? colors.accent : phase === 'past' ? colors.textSecondary : colors.text;
    const nameColor = phase === 'past' ? colors.textSecondary : colors.text;
    return (
      <HStack
        key={`${lesson.start}-${lesson.title}`}
        spacing={8}
        alignment="center"
        modifiers={[opacity(phase === 'past' ? 0.5 : 1)]}>
        <Text
          modifiers={[
            font({ size: 12, weight: 'semibold', design: 'monospaced' }),
            monospacedDigit(),
            foregroundStyle(timeColor),
            frame({ width: 40, alignment: 'leading' }),
          ]}>
          {lesson.start}
        </Text>
        <Text
          modifiers={[
            font({ size: 13, weight: phase === 'now' ? 'bold' : 'semibold' }),
            foregroundStyle(nameColor),
            lineLimit(1),
            layoutPriority(1),
          ]}>
          {lesson.title}
        </Text>
      </HStack>
    );
  };

  const emptyLine = (
    <Text modifiers={[font({ size: 13 }), foregroundStyle(colors.textSecondary)]}>Пар нет</Text>
  );

  const homeModifiers = [
    containerBackground(colors.surface, 'widget'),
    widgetURL('edufocus://schedule'),
    frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
  ];

  if (family === 'systemSmall') {
    const rows = windowed(props.today, 3);
    return (
      <VStack alignment="leading" spacing={6} modifiers={homeModifiers}>
        <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(colors.text), lineLimit(1)]}>
          {props.todayLabel}
        </Text>
        {rows.length === 0 ? emptyLine : rows.map(lessonRow)}
      </VStack>
    );
  }

  const todayLimit = family === 'systemLarge' ? 8 : 5;
  const todayRows = windowed(props.today, todayLimit);
  const tomorrowRows = family === 'systemLarge' ? props.tomorrow.slice(0, 4) : [];

  return (
    <VStack alignment="leading" spacing={8} modifiers={homeModifiers}>
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(colors.text), lineLimit(1)]}>
          {props.todayLabel}
        </Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(colors.textSecondary), lineLimit(1)]}>
          {props.weekLabel}
        </Text>
      </VStack>

      {todayRows.length === 0 ? emptyLine : todayRows.map(lessonRow)}

      {family === 'systemLarge' ? (
        <VStack alignment="leading" spacing={6}>
          <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(colors.text)]}>
            {props.tomorrowLabel}
          </Text>
          {tomorrowRows.length === 0
            ? emptyLine
            : tomorrowRows.map((lesson) => (
                <HStack key={`${lesson.start}-${lesson.title}`} spacing={8} alignment="center">
                  <Text
                    modifiers={[
                      font({ size: 12, weight: 'semibold', design: 'monospaced' }),
                      monospacedDigit(),
                      foregroundStyle(colors.textSecondary),
                      frame({ width: 40, alignment: 'leading' }),
                    ]}>
                    {lesson.start}
                  </Text>
                  <Text
                    modifiers={[
                      font({ size: 13, weight: 'semibold' }),
                      foregroundStyle(colors.text),
                      lineLimit(1),
                      layoutPriority(1),
                    ]}>
                    {lesson.title}
                  </Text>
                </HStack>
              ))}
        </VStack>
      ) : null}
    </VStack>
  );
};

export default createWidget<ScheduleWidgetProps>('ScheduleWidget', ScheduleWidget, {
  weekLabel: 'I неделя',
  todayLabel: 'Пн, 1 ноября',
  tomorrowLabel: 'Завтра',
  today: [],
  tomorrow: [],
  colorScheme: 'light',
  updatedAt: 0,
});
