import { Column, HorizontalDivider, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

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

const HomeworkWidget = (props: HomeworkWidgetProps) => {
  'widget';
  const {
    WIDGET_ACCENT,
    WIDGET_ACCENT_SOFT,
    WIDGET_DIVIDER,
    WIDGET_SURFACE,
    WIDGET_TEXT,
    WIDGET_TEXT_SECONDARY,
  } = {
    WIDGET_ACCENT: '#1B6B4A',
    WIDGET_ACCENT_SOFT: '#D8EFE4',
    WIDGET_DIVIDER: '#E0E1E6',
    WIDGET_SURFACE: '#FFFFFF',
    WIDGET_TEXT: '#1B1B1F',
    WIDGET_TEXT_SECONDARY: '#60646C',
  };
  const allClear = props.pendingCount === 0 && props.lessonCount > 0;
  const items = props.items.slice(0, 3);

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        background(WIDGET_SURFACE),
        paddingAll(12),
        cornerRadius(20),
      ]}>
      <Text color={WIDGET_ACCENT} style={{ fontSize: 12, fontWeight: '700' }}>
        Домашка
      </Text>
      <Text color={WIDGET_TEXT} style={{ fontSize: 13, fontWeight: '600' }}>
        {props.todayLabel}
      </Text>
      <Column modifiers={[background(WIDGET_ACCENT_SOFT), cornerRadius(12), paddingAll(10)]}>
        <Text color={WIDGET_ACCENT} style={{ fontSize: 22, fontWeight: '700' }}>
          {allClear ? '✓' : String(props.pendingCount)}
        </Text>
        <Text color={WIDGET_TEXT} style={{ fontSize: 12, fontWeight: '600' }}>
          {allClear ? 'Всё готово' : 'осталось сделать'}
        </Text>
      </Column>
      <HorizontalDivider thickness={1} color={WIDGET_DIVIDER} />
      {items.length === 0 ? (
        <Text color={WIDGET_TEXT_SECONDARY} style={{ fontSize: 12 }}>
          Записей ДЗ на сегодня нет
        </Text>
      ) : (
        items.map((item) => (
          <Column key={`${item.subject}:${item.time}`} modifiers={[paddingAll(4)]}>
            <Text
              color={item.status === 'done' ? WIDGET_TEXT_SECONDARY : WIDGET_TEXT}
              maxLines={1}
              style={{ fontSize: 12, fontWeight: '600' }}>
              {item.status === 'done' ? '✓ ' : ''}
              {item.subject}
            </Text>
            <Text color={WIDGET_TEXT_SECONDARY} maxLines={1} style={{ fontSize: 11 }}>
              {item.time}
              {item.preview ? ` · ${item.preview}` : ''}
            </Text>
          </Column>
        ))
      )}
    </Column>
  );
};

export default createWidget<HomeworkWidgetProps>('HomeworkWidget', HomeworkWidget, FALLBACK);