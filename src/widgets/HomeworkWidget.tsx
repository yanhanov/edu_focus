import { Text, VStack } from '@expo/ui/swift-ui';
import { background, cornerRadius, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { HomeworkWidgetProps } from '@/widgets/widget-props-types';

const FALLBACK: HomeworkWidgetProps = {
  todayLabel: 'Сегодня',
  weekLabel: 'Edu Focus',
  pendingCount: 0,
  doneCount: 0,
  lessonCount: 0,
  items: [],
  updatedAt: 0,
};

const HomeworkWidget = (props: HomeworkWidgetProps, environment: WidgetEnvironment) => {
  'widget';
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
  const allClear = props.pendingCount === 0 && props.lessonCount > 0;
  const items = props.items.slice(0, environment.widgetFamily === 'systemSmall' ? 0 : 4);

  const summary = (
    <VStack
      alignment="leading"
      spacing={4}
      modifiers={[padding({ all: 10 }), background(WIDGET_ACCENT_SOFT), cornerRadius(12)]}>
      <Text modifiers={[font({ size: 20, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>
        {allClear ? '✓' : String(props.pendingCount)}
      </Text>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>
        {allClear ? 'Всё готово' : 'осталось сделать'}
      </Text>
      <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
        {props.doneCount > 0 ? `готово: ${props.doneCount}` : `${props.lessonCount} предметов`}
      </Text>
    </VStack>
  );

  if (environment.widgetFamily === 'systemSmall') {
    return (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ all: 14 })]}>
        <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>Домашка</Text>
        {summary}
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{props.todayLabel}</Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={8} modifiers={[padding({ all: 14 })]}>
      <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>Домашка</Text>
      <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>{props.todayLabel}</Text>
      {summary}
      {items.length === 0 ? (
        <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
          Записей ДЗ на сегодня нет
        </Text>
      ) : (
        items.map((item) => (
          <VStack key={`${item.subject}:${item.time}`} alignment="leading" spacing={2} modifiers={[padding({ vertical: 4 })]}>
            <Text
              modifiers={[
                font({ size: 12, weight: 'semibold' }),
                foregroundStyle(item.status === 'done' ? WIDGET_TEXT_SECONDARY : WIDGET_TEXT),
              ]}>
              {item.status === 'done' ? '✓ ' : ''}
              {item.subject}
            </Text>
            <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
              {item.time}
              {item.preview ? ` · ${item.preview}` : ''}
            </Text>
          </VStack>
        ))
      )}
    </VStack>
  );
};

export default createWidget<HomeworkWidgetProps>('HomeworkWidget', HomeworkWidget, FALLBACK);