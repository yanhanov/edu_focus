import { Text, VStack } from '@expo/ui/swift-ui';
import { background, cornerRadius, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { ScheduleWidgetProps, WidgetLesson } from '@/features/schedule/lib/schedule';

const ScheduleWidget = (props: ScheduleWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  // Inlined for expo-widgets layout eval (see widget-theme-bind.ts).
  const {
    WIDGET_ACCENT,
    WIDGET_ACCENT_SOFT,
    WIDGET_TEXT,
    WIDGET_TEXT_SECONDARY,
  } = {
    WIDGET_ACCENT: '#1B6B4A',
    WIDGET_ACCENT_SOFT: '#D8EFE4',
    WIDGET_TEXT: '#1B1B1F',
    WIDGET_TEXT_SECONDARY: '#60646C',
  };

  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const resolveNowLessonState = (today: WidgetLesson[], at = new Date()) => {
    const nowMinutes = at.getHours() * 60 + at.getMinutes();
    const current = today.find(
      (lesson) => toMinutes(lesson.start) <= nowMinutes && nowMinutes < toMinutes(lesson.end),
    );
    const next = today.find((lesson) => toMinutes(lesson.start) > nowMinutes);

    if (current) {
      return {
        badge: 'Сейчас',
        title: current.title,
        meta: `${current.start}–${current.end}`,
      };
    }
    if (next) {
      const beforeFirst = today.length > 0 && nowMinutes < toMinutes(today[0]!.start);
      return {
        badge: beforeFirst ? 'Скоро' : 'Дальше',
        title: next.title,
        meta: beforeFirst ? `в ${next.start}` : `с ${next.start}`,
      };
    }
    return {
      badge: 'Сегодня',
      title: today.length === 0 ? 'Пар нет' : 'Свободно',
      meta: today.length === 0 ? 'Занятий нет' : 'Пары закончились',
    };
  };

  const nowState = resolveNowLessonState(props.today);
  const family = environment.widgetFamily;

  if (family === 'accessoryInline') {
    return (
      <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT)]}>
        {`${nowState.badge}: ${nowState.title}`}
      </Text>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={3}>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>
          {nowState.badge}
        </Text>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>
          {nowState.title}
        </Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{nowState.meta}</Text>
      </VStack>
    );
  }

  if (family === 'systemSmall') {
    return (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ all: 14 })]}>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>Edu Focus</Text>
        <VStack
          alignment="leading"
          spacing={4}
          modifiers={[padding({ all: 10 }), background(WIDGET_ACCENT_SOFT), cornerRadius(14)]}>
          <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>
            {nowState.badge}
          </Text>
          <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(WIDGET_TEXT)]}>
            {nowState.title}
          </Text>
          <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{nowState.meta}</Text>
        </VStack>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{props.todayLabel}</Text>
      </VStack>
    );
  }

  const tomorrow = props.tomorrow.slice(0, family === 'systemLarge' ? 6 : 3);

  return (
    <VStack alignment="leading" spacing={8} modifiers={[padding({ all: 14 })]}>
      <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>Edu Focus</Text>
      <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>
        {props.todayLabel}
      </Text>
      <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{props.weekLabel}</Text>

      <VStack
        alignment="leading"
        spacing={4}
        modifiers={[padding({ all: 10 }), background(WIDGET_ACCENT_SOFT), cornerRadius(14)]}>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>
          {nowState.badge}
        </Text>
        <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(WIDGET_TEXT)]}>
          {nowState.title}
        </Text>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{nowState.meta}</Text>
      </VStack>

      {family === 'systemLarge' && props.today.length > 0 ? (
        <>
          <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(WIDGET_TEXT)]}>Сегодня</Text>
          {props.today.map((lesson) => (
            <Text
              key={`${lesson.start}-${lesson.title}`}
              modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
              {`${lesson.start}  ${lesson.title}`}
            </Text>
          ))}
        </>
      ) : null}

      <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(WIDGET_TEXT)]}>
        {props.tomorrowLabel}
      </Text>
      {tomorrow.length === 0 ? (
        <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>Завтра пар нет</Text>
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
  );
};

export default createWidget<ScheduleWidgetProps>('ScheduleWidget', ScheduleWidget, {
  weekLabel: '11701126 · I неделя',
  todayLabel: 'Пн, 1 ноября',
  tomorrowLabel: 'Завтра · Вт',
  today: [],
  tomorrow: [],
  updatedAt: 0,
});