import { Text, VStack } from '@expo/ui/swift-ui';
import { background, cornerRadius, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { ScheduleWidgetProps, WidgetLesson } from '@/features/schedule/lib/schedule';

const ScheduleWidget = (props: ScheduleWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const {
    WIDGET_ACCENT,
    WIDGET_ACCENT_SOFT,
    WIDGET_TEXT,
    WIDGET_TEXT_SECONDARY,
    WIDGET_SURFACE,
  } = JSON.parse(
    '{"WIDGET_ACCENT":"#1B6B4A","WIDGET_ACCENT_SOFT":"#D8EFE4","WIDGET_TEXT":"#1B1B1F","WIDGET_TEXT_SECONDARY":"#60646C","WIDGET_SURFACE":"#FFFFFF","WIDGET_DIVIDER":"#E0E1E6"}',
  );

  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const resolveNow = (today: WidgetLesson[], at = new Date()) => {
    const nowMinutes = at.getHours() * 60 + at.getMinutes();
    const current = today.find(
      (l) => toMinutes(l.start) <= nowMinutes && nowMinutes < toMinutes(l.end),
    );
    const next = today.find((l) => toMinutes(l.start) > nowMinutes);

    if (current) {
      return {
        badge: 'Сейчас',
        title: current.title,
        meta: `${current.start}–${current.end}`,
        place: current.place,
      };
    }
    if (next) {
      const beforeFirst = today.length > 0 && nowMinutes < toMinutes(today[0]!.start);
      return {
        badge: beforeFirst ? 'Скоро' : 'Дальше',
        title: next.title,
        meta: `${beforeFirst ? 'в' : 'с'} ${next.start}`,
        place: next.place,
      };
    }
    return {
      badge: 'Сегодня',
      title: today.length === 0 ? 'Пар нет' : 'Свободно',
      meta: today.length === 0 ? 'Занятий нет' : 'Пары закончились',
      place: '',
    };
  };

  const at =
    environment && typeof (environment as { date?: Date }).date !== 'undefined'
      ? (environment as { date?: Date }).date ?? new Date()
      : new Date();
  const now = resolveNow(props.today, at instanceof Date ? at : new Date());
  const family = environment.widgetFamily;

  if (family === 'accessoryInline') {
    return (
      <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(WIDGET_TEXT)]}>
        {`${now.badge}: ${now.title}`}
      </Text>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>{now.badge}</Text>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>
          {now.title}
        </Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{now.meta}</Text>
      </VStack>
    );
  }

  const rootPad = padding({ all: 16 });
  const hero = (
    <VStack
      alignment="leading"
      spacing={6}
      modifiers={[padding({ all: 12 }), background(WIDGET_ACCENT_SOFT), cornerRadius(14)]}>
      <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>{now.badge}</Text>
      <Text modifiers={[font({ size: 16, weight: 'bold' }), foregroundStyle(WIDGET_TEXT)]}>{now.title}</Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{now.meta}</Text>
      {now.place ? (
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{now.place}</Text>
      ) : null}
    </VStack>
  );

  if (family === 'systemSmall') {
    return (
      <VStack alignment="leading" spacing={10} modifiers={[rootPad, background(WIDGET_SURFACE)]}>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>
          {props.todayLabel}
        </Text>
        {hero}
      </VStack>
    );
  }

  const tomorrow = props.tomorrow.slice(0, family === 'systemLarge' ? 5 : 3);

  return (
    <VStack alignment="leading" spacing={10} modifiers={[rootPad, background(WIDGET_SURFACE)]}>
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>
          {props.todayLabel}
        </Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{props.weekLabel}</Text>
      </VStack>

      {hero}

      {family === 'systemLarge' && props.today.length > 0 ? (
        <VStack alignment="leading" spacing={4}>
          <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(WIDGET_TEXT)]}>День</Text>
          {props.today.map((lesson) => (
            <Text
              key={`${lesson.start}-${lesson.title}`}
              modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
              {`${lesson.start}  ${lesson.title}`}
            </Text>
          ))}
        </VStack>
      ) : null}

      <VStack alignment="leading" spacing={4}>
        <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(WIDGET_TEXT)]}>
          {props.tomorrowLabel}
        </Text>
        {tomorrow.length === 0 ? (
          <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>Пар нет</Text>
        ) : (
          tomorrow.map((lesson) => (
            <Text
              key={`${lesson.start}-${lesson.title}`}
              modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
              {`${lesson.start}  ${lesson.title}`}
            </Text>
          ))
        )}
      </VStack>
    </VStack>
  );
};

export default createWidget<ScheduleWidgetProps>('ScheduleWidget', ScheduleWidget, {
  weekLabel: 'I неделя',
  todayLabel: 'Пн, 1 ноября',
  tomorrowLabel: 'Завтра',
  today: [],
  tomorrow: [],
  updatedAt: 0,
});