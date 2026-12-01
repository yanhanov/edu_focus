import { Text, VStack } from '@expo/ui/swift-ui';
import { background, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { HomeworkWidgetProps } from '@/widgets/widget-props-types';

const FALLBACK: HomeworkWidgetProps = {
  todayLabel: 'Сегодня',
  pendingCount: 0,
  doneCount: 0,
  lessonCount: 0,
  items: [],
  updatedAt: 0,
};

const HomeworkWidget = (props: HomeworkWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const { WIDGET_ACCENT, WIDGET_TEXT, WIDGET_TEXT_SECONDARY, WIDGET_SURFACE } = JSON.parse(
    '{"WIDGET_ACCENT":"#1B6B4A","WIDGET_ACCENT_SOFT":"#D8EFE4","WIDGET_TEXT":"#1B1B1F","WIDGET_TEXT_SECONDARY":"#60646C","WIDGET_SURFACE":"#FFFFFF","WIDGET_DIVIDER":"#E0E1E6"}',
  );

  const allDone = props.lessonCount > 0 && props.pendingCount === 0;
  const small = environment.widgetFamily === 'systemSmall';
  const items = props.items.slice(0, small ? 0 : 4);

  const statusLine = allDone
    ? 'Всё сделано'
    : props.pendingCount > 0
      ? `${props.pendingCount} осталось${props.doneCount > 0 ? ` · ${props.doneCount} готово` : ''}`
      : 'Нет записей ДЗ';

  if (small) {
    return (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ all: 16 }), background(WIDGET_SURFACE)]}>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{props.todayLabel}</Text>
        <Text modifiers={[font({ size: 22, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>
          {allDone ? '✓' : String(props.pendingCount)}
        </Text>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>{statusLine}</Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={10} modifiers={[padding({ all: 16 }), background(WIDGET_SURFACE)]}>
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>Домашка</Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
          {props.todayLabel} · {statusLine}
        </Text>
      </VStack>

      {items.length === 0 ? (
        <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>Записей на сегодня нет</Text>
      ) : (
        items.map((item) => (
          <VStack key={`${item.subject}:${item.time}`} alignment="leading" spacing={2}>
            <Text
              modifiers={[
                font({ size: 13, weight: 'semibold' }),
                foregroundStyle(item.status === 'done' ? WIDGET_TEXT_SECONDARY : WIDGET_TEXT),
              ]}>
              {item.status === 'done' ? `✓ ${item.subject}` : item.subject}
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