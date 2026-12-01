import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, padding, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import type { NowWidgetProps } from '@/widgets/widget-props-types';

const FALLBACK: NowWidgetProps = {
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
  const { WIDGET_ACCENT, WIDGET_ACCENT_SOFT, WIDGET_SURFACE, WIDGET_TEXT, WIDGET_TEXT_SECONDARY } =
    JSON.parse(
      '{"WIDGET_ACCENT":"#1B6B4A","WIDGET_ACCENT_SOFT":"#D8EFE4","WIDGET_TEXT":"#1B1B1F","WIDGET_TEXT_SECONDARY":"#60646C","WIDGET_SURFACE":"#FFFFFF","WIDGET_DIVIDER":"#E0E1E6"}',
    );
  const accentCard = props.badge === 'Сейчас';

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        background(WIDGET_SURFACE),
        paddingAll(12),
        cornerRadius(20),
      ]}>
      <Text color={WIDGET_TEXT_SECONDARY} style={{ fontSize: 11 }}>
        {props.todayLabel}
      </Text>
      <Column
        modifiers={[
          background(accentCard ? WIDGET_ACCENT_SOFT : WIDGET_SURFACE),
          cornerRadius(12),
          paddingAll(10),
        ]}>
        <Text color={WIDGET_ACCENT} style={{ fontSize: 10, fontWeight: '700' }}>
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
        {props.remainingCount > 0 ? (
          <Text color={WIDGET_ACCENT} modifiers={[padding(4, 0, 0, 0)]} style={{ fontSize: 11, fontWeight: '600' }}>
            {`Ещё ${props.remainingCount} пар`}
          </Text>
        ) : null}
      </Column>
    </Column>
  );
};

export default createWidget<NowWidgetProps>('NowWidget', NowWidget, FALLBACK);