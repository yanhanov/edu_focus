import { Card, Column, Row, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import type { NowWidgetProps } from '@/widgets/widget-props-types';

const FALLBACK: NowWidgetProps = {
  weekLabel: 'Edu Focus',
  todayLabel: 'Сегодня',
  badge: 'Сейчас',
  title: 'Откройте приложение',
  meta: '—',
  place: '',
  remainingCount: 0,
  updatedAt: 0,
};

const NowWidget = (props: NowWidgetProps) => {
  'widget';
  const {
    WIDGET_ACCENT,
    WIDGET_ACCENT_SOFT,
    WIDGET_SURFACE,
    WIDGET_TEXT,
    WIDGET_TEXT_SECONDARY,
  } = {
    WIDGET_ACCENT: '#1B6B4A',
    WIDGET_ACCENT_SOFT: '#D8EFE4',
    WIDGET_SURFACE: '#FFFFFF',
    WIDGET_TEXT: '#1B1B1F',
    WIDGET_TEXT_SECONDARY: '#60646C',
  };
  const highlight = props.badge === 'Сейчас';

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        background(WIDGET_SURFACE),
        paddingAll(12),
        cornerRadius(20),
      ]}>
      <Text color={WIDGET_ACCENT} style={{ fontSize: 11, fontWeight: '700' }}>
        {props.badge}
      </Text>
      <Text color={WIDGET_TEXT} maxLines={2} style={{ fontSize: 15, fontWeight: '700', lineHeight: 19 }}>
        {props.title}
      </Text>
      <Text color={WIDGET_TEXT_SECONDARY} style={{ fontSize: 12 }}>
        {props.meta}
      </Text>
      {props.place ? (
        <Text color={WIDGET_TEXT_SECONDARY} maxLines={1} style={{ fontSize: 11 }}>
          {props.place}
        </Text>
      ) : null}
      <Card colors={{ containerColor: highlight ? WIDGET_ACCENT_SOFT : WIDGET_SURFACE }} modifiers={[]}>
        <Row modifiers={[paddingAll(8)]}>
          <Column>
            <Text color={WIDGET_TEXT_SECONDARY} style={{ fontSize: 10, fontWeight: '600' }}>
              {props.todayLabel}
            </Text>
            <Text color={WIDGET_TEXT_SECONDARY} style={{ fontSize: 10 }}>
              {props.remainingCount > 0 ? `ещё ${props.remainingCount} пар` : 'на сегодня всё'}
            </Text>
          </Column>
        </Row>
      </Card>
    </Column>
  );
};

export default createWidget<NowWidgetProps>('NowWidget', NowWidget, FALLBACK);