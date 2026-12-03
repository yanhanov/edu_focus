import { Column, Row, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  padding,
  paddingAll,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { HomeworkWidgetProps } from '@/widgets/widget-props-types';

const FALLBACK: HomeworkWidgetProps = {
  dayLabel: 'Сегодня',
  pendingCount: 0,
  items: [],
  colorScheme: 'light',
  updatedAt: 0,
};

const HomeworkWidget = (props: HomeworkWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const themes = JSON.parse(
    '{"light":{"accent":"#1B6B4A","accentSoft":"#D8EFE4","text":"#000000","textSecondary":"#60646C","surface":"#FFFFFF","rail":"#E0E1E6"},"dark":{"accent":"#7DDBB3","accentSoft":"#1A3329","text":"#FFFFFF","textSecondary":"#B0B4BA","surface":"#000000","rail":"#2E3135"}}',
  );
  const scheme = (environment?.colorScheme ?? props.colorScheme) === 'dark' ? 'dark' : 'light';
  const colors = themes[scheme];
  const pad = 8;
  const items = props.items.slice(0, 4);

  const chip = (label: string) => (
    <Text
      color={colors.accent}
      modifiers={[background(colors.accentSoft), cornerRadius(8), padding(6, 2, 6, 2)]}
      style={{ fontSize: 10, fontWeight: '700' }}>
      {label}
    </Text>
  );

  return (
    <Column
      verticalArrangement={{ spacedBy: 4 }}
      modifiers={[fillMaxSize(), background(colors.surface), paddingAll(pad)]}>
      <Row verticalAlignment="center" modifiers={[fillMaxWidth()]}>
        <Text color={colors.accent} style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>
          ДЗ
        </Text>
        <Text
          color={colors.textSecondary}
          modifiers={[padding(8, 0, 0, 0)]}
          style={{ fontSize: 11, fontWeight: '500' }}>
          {props.dayLabel}
        </Text>
        {props.pendingCount > 0 ? (
          <Row modifiers={[fillMaxWidth()]} horizontalArrangement="end">
            {chip(String(props.pendingCount))}
          </Row>
        ) : null}
      </Row>

      {items.length === 0 ? (
        <Text color={colors.text} style={{ fontSize: 15, fontWeight: '600' }}>
          ДЗ нет
        </Text>
      ) : (
        items.map((item) => (
          <Row key={`${item.subject}:${item.time}`} verticalAlignment="center" modifiers={[fillMaxWidth()]}>
            <Text
              color={colors.textSecondary}
              maxLines={1}
              modifiers={[width(44)]}
              style={{ fontSize: 12, fontWeight: '600', fontFamily: 'monospace' }}>
              {item.time}
            </Text>
            <Text
              color={colors.text}
              maxLines={1}
              overflow="ellipsis"
              modifiers={[fillMaxWidth(), padding(8, 0, 8, 0)]}
              style={{ fontSize: 13, fontWeight: '500' }}>
              {item.subject}
            </Text>
            {chip('ДЗ')}
          </Row>
        ))
      )}
    </Column>
  );
};

export default createWidget<HomeworkWidgetProps>('HomeworkWidget', HomeworkWidget, FALLBACK);
