import { Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  opacity,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { HomeworkWidgetProps } from '@/widgets/widget-props-types';

const FALLBACK: HomeworkWidgetProps = {
  todayLabel: 'Сегодня',
  pendingCount: 0,
  doneCount: 0,
  lessonCount: 0,
  items: [],
  colorScheme: 'light',
  updatedAt: 0,
};

const HomeworkWidget = (props: HomeworkWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const themes = JSON.parse(
    '{"light":{"accent":"#1B6B4A","text":"#000000","textSecondary":"#60646C","surface":"#FFFFFF"},"dark":{"accent":"#7DDBB3","text":"#FFFFFF","textSecondary":"#B0B4BA","surface":"#000000"}}',
  );
  const scheme = (environment.colorScheme ?? props.colorScheme) === 'dark' ? 'dark' : 'light';
  const colors = themes[scheme];
  const small = environment.widgetFamily === 'systemSmall';
  const hasRecords = props.pendingCount > 0 || props.doneCount > 0;
  const allDone = hasRecords && props.pendingCount === 0;
  const items = props.items.slice(0, small ? 0 : 4);

  const homeModifiers = [
    containerBackground(colors.surface, 'widget'),
    widgetURL('edufocus://homework'),
    frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
  ];

  if (small) {
    const word = allDone ? 'готово' : hasRecords ? 'осталось' : 'записей';
    const value = allDone ? '✓' : hasRecords ? String(props.pendingCount) : '—';
    return (
      <VStack alignment="leading" spacing={6} modifiers={homeModifiers}>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(colors.textSecondary)]}>{props.todayLabel}</Text>
        <Text modifiers={[font({ size: 28, weight: 'bold' }), foregroundStyle(colors.accent)]}>{value}</Text>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(colors.text)]}>{word}</Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={8} modifiers={homeModifiers}>
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(colors.text)]}>Домашка</Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(colors.textSecondary), lineLimit(1)]}>
          {props.todayLabel}
        </Text>
      </VStack>

      {items.length === 0 ? (
        <Text modifiers={[font({ size: 13 }), foregroundStyle(colors.textSecondary)]}>Записей на сегодня нет</Text>
      ) : (
        items.map((item) => (
          <VStack
            key={`${item.subject}:${item.time}`}
            alignment="leading"
            spacing={2}
            modifiers={[opacity(item.status === 'done' ? 0.55 : 1)]}>
            <Text
              modifiers={[
                font({ size: 13, weight: 'semibold' }),
                foregroundStyle(item.status === 'done' ? colors.textSecondary : colors.text),
                lineLimit(1),
              ]}>
              {item.subject}
            </Text>
            <Text modifiers={[font({ size: 11 }), foregroundStyle(colors.textSecondary), lineLimit(1)]}>
              {item.preview || item.time}
            </Text>
          </VStack>
        ))
      )}
    </VStack>
  );
};

export default createWidget<HomeworkWidgetProps>('HomeworkWidget', HomeworkWidget, FALLBACK);
