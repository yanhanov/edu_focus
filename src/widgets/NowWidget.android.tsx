import { Column, Row, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  padding,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { NowWidgetProps } from '@/widgets/widget-props-types';

const FALLBACK: NowWidgetProps = {
  badge: 'Сегодня',
  title: 'Откройте приложение',
  start: '',
  place: '',
  homework: 'none',
  kind: 'empty',
  remainingCount: 0,
  colorScheme: 'light',
  updatedAt: 0,
};

const NowWidget = (props: NowWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const themes = JSON.parse(
    '{"light":{"accent":"#1B6B4A","accentSoft":"#D8EFE4","text":"#000000","textSecondary":"#60646C","surface":"#FFFFFF","rail":"#E0E1E6"},"dark":{"accent":"#7DDBB3","accentSoft":"#1A3329","text":"#FFFFFF","textSecondary":"#B0B4BA","surface":"#000000","rail":"#2E3135"}}',
  );
  const scheme = (environment?.colorScheme ?? props.colorScheme) === 'dark' ? 'dark' : 'light';
  const colors = themes[scheme];
  const extra = [props.place, props.remainingCount > 1 ? `ещё ${props.remainingCount - 1}` : '']
    .filter(Boolean)
    .join(' · ');

  return (
    <Column
      verticalArrangement="spaceBetween"
      modifiers={[fillMaxSize(), background(colors.surface), paddingAll(10)]}>
      <Row verticalAlignment="center" modifiers={[fillMaxWidth()]}>
        <Text color={colors.accent} style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>
          {props.badge.toUpperCase()}
        </Text>
        {props.homework === 'todo' ? (
          <Row modifiers={[fillMaxWidth()]} horizontalArrangement="end">
            <Text
              color={colors.accent}
              modifiers={[background(colors.accentSoft), cornerRadius(8), padding(6, 2, 6, 2)]}
              style={{ fontSize: 10, fontWeight: '700' }}>
              ДЗ
            </Text>
          </Row>
        ) : null}
      </Row>
      {props.start ? (
        <Text color={colors.text} style={{ fontSize: 32, fontWeight: '700', fontFamily: 'monospace' }}>
          {props.start}
        </Text>
      ) : null}
      <Column verticalArrangement={{ spacedBy: 2 }} modifiers={[fillMaxWidth()]}>
        <Text
          color={colors.text}
          maxLines={2}
          overflow="ellipsis"
          modifiers={[fillMaxWidth()]}
          style={{ fontSize: 15, fontWeight: '700', lineHeight: 18 }}>
          {props.title}
        </Text>
        {extra ? (
          <Text color={colors.textSecondary} maxLines={1} overflow="ellipsis" style={{ fontSize: 12 }}>
            {extra}
          </Text>
        ) : null}
      </Column>
    </Column>
  );
};

export default createWidget<NowWidgetProps>('NowWidget', NowWidget, FALLBACK);
