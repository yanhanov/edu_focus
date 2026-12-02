import { HStack, RoundedRectangle, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  kerning,
  layoutPriority,
  lineLimit,
  monospacedDigit,
  opacity,
  padding,
  shapes,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { ScheduleWidgetProps, WidgetLesson } from '@/features/schedule/lib/schedule';

const ScheduleWidget = (props: ScheduleWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const themes = JSON.parse(
    '{"light":{"accent":"#1B6B4A","accentSoft":"#D8EFE4","text":"#000000","textSecondary":"#60646C","surface":"#FFFFFF","rail":"#E0E1E6"},"dark":{"accent":"#7DDBB3","accentSoft":"#1A3329","text":"#FFFFFF","textSecondary":"#B0B4BA","surface":"#000000","rail":"#2E3135"}}',
  );
  const family = environment.widgetFamily;
  const accessory =
    family === 'accessoryInline' ||
    family === 'accessoryRectangular' ||
    environment.widgetRenderingMode === 'vibrant' ||
    environment.widgetRenderingMode === 'accented';
  const scheme = (environment.colorScheme ?? props.colorScheme) === 'dark' ? 'dark' : 'light';
  const colors = themes[scheme];
  const at = environment.date instanceof Date ? environment.date : new Date();
  const nowMinutes = at.getHours() * 60 + at.getMinutes();

  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const todayOver =
    props.today.length === 0 || props.today.every((lesson) => toMinutes(lesson.end) <= nowMinutes);
  const showTomorrow = todayOver && props.tomorrow.length > 0;
  const live = !showTomorrow;
  const lessons = showTomorrow ? props.tomorrow : props.today;
  const dayTitle = showTomorrow ? 'ЗАВТРА' : 'СЕГОДНЯ';
  const weekday = showTomorrow ? props.tomorrowWeekday : props.todayWeekday;
  let pending = 0;
  for (let index = 0; index < lessons.length; index += 1) {
    const lesson = lessons[index];
    if (lesson.homework !== 'todo') {
      continue;
    }
    const first = lessons.findIndex(
      (other) => other.homework === 'todo' && other.title === lesson.title,
    );
    if (first === index) {
      pending += 1;
    }
  }

  const limit =
    family === 'systemLarge' ? 8 : family === 'systemSmall' ? 3 : 5;

  const visible = (() => {
    if (lessons.length <= limit) {
      return lessons;
    }
    if (!live) {
      return lessons.slice(0, limit);
    }
    const firstOpen = lessons.findIndex((lesson) => toMinutes(lesson.end) > nowMinutes);
    const start = firstOpen < 0 ? 0 : firstOpen;
    return lessons.slice(start, start + limit);
  })();

  const featured = visible[0] ?? lessons[0];
  const primary = accessory ? { type: 'hierarchical', style: 'primary' } : colors.accent;
  const titleColor = accessory ? { type: 'hierarchical', style: 'primary' } : colors.text;
  const secondary = accessory ? { type: 'hierarchical', style: 'secondary' } : colors.textSecondary;

  if (family === 'accessoryInline') {
    const line = featured
      ? `${dayTitle} ${featured.start} ${featured.title}${featured.homework === 'todo' ? ' ДЗ' : ''}`
      : `${dayTitle}: пар нет`;
    return (
      <Text modifiers={[font({ size: 12 }), foregroundStyle(secondary), widgetURL('edufocus://schedule')]}>
        {line}
      </Text>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2} modifiers={[widgetURL('edufocus://schedule')]}>
        <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(primary)]}>{dayTitle}</Text>
        {featured ? (
          <>
            <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(titleColor), lineLimit(1)]}>
              {`${featured.start}  ${featured.title}`}
            </Text>
            <Text modifiers={[font({ size: 11 }), foregroundStyle(secondary)]}>
              {featured.homework === 'todo' ? 'Есть ДЗ' : featured.place || weekday}
            </Text>
          </>
        ) : (
          <Text modifiers={[font({ size: 13 }), foregroundStyle(secondary)]}>Пар нет</Text>
        )}
      </VStack>
    );
  }

  const homeModifiers = [
    containerBackground(colors.surface, 'widget'),
    widgetURL('edufocus://schedule'),
    frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
  ];

  const chip = (label: string) => (
    <Text
      modifiers={[
        font({ size: 9, weight: 'bold' }),
        foregroundStyle(colors.accent),
        padding({ horizontal: 6, vertical: 2 }),
        background(colors.accentSoft, shapes.capsule()),
      ]}>
      {label}
    </Text>
  );

  const lessonRow = (lesson: WidgetLesson) => {
    const start = toMinutes(lesson.start);
    const end = toMinutes(lesson.end);
    const phase = !live ? 'upcoming' : end <= nowMinutes ? 'past' : start <= nowMinutes ? 'now' : 'upcoming';
    const rail = phase === 'now' ? colors.accent : colors.rail;
    const timeColor = phase === 'now' ? colors.accent : phase === 'past' ? colors.textSecondary : colors.text;
    const nameColor = phase === 'past' ? colors.textSecondary : colors.text;
    return (
      <HStack
        key={`${lesson.start}-${lesson.title}`}
        spacing={8}
        alignment="center"
        modifiers={[opacity(phase === 'past' ? 0.45 : 1)]}>
        <RoundedRectangle
          cornerRadius={2}
          modifiers={[foregroundStyle(rail), frame({ width: 3, height: 22 })]}
        />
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
            font({ size: 13, weight: phase === 'now' ? 'bold' : 'medium' }),
            foregroundStyle(nameColor),
            lineLimit(1),
            layoutPriority(1),
          ]}>
          {lesson.title}
        </Text>
        <Spacer />
        {lesson.homework === 'todo' ? chip('ДЗ') : null}
      </HStack>
    );
  };

  return (
    <VStack alignment="leading" spacing={family === 'systemSmall' ? 6 : 8} modifiers={homeModifiers}>
      <HStack spacing={8} alignment="center">
        <Text
          modifiers={[
            font({ size: 11, weight: 'bold' }),
            kerning(0.8),
            foregroundStyle(colors.accent),
          ]}>
          {dayTitle}
        </Text>
        <Text modifiers={[font({ size: 11, weight: 'medium' }), foregroundStyle(colors.textSecondary)]}>
          {weekday}
        </Text>
        <Spacer />
        {pending > 0 ? chip(`${pending} ДЗ`) : null}
      </HStack>

      {visible.length === 0 ? (
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(colors.text)]}>Пар нет</Text>
      ) : (
        <VStack alignment="leading" spacing={family === 'systemSmall' ? 5 : 7}>
          {visible.map(lessonRow)}
        </VStack>
      )}
    </VStack>
  );
};

export default createWidget<ScheduleWidgetProps>('ScheduleWidget', ScheduleWidget, {
  weekLabel: 'I неделя',
  todayLabel: 'Пн, 1 ноября',
  tomorrowLabel: 'Завтра',
  todayWeekday: 'Пн',
  tomorrowWeekday: 'Вт',
  today: [],
  tomorrow: [],
  colorScheme: 'light',
  updatedAt: 0,
});
