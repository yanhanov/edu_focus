import { Text, VStack } from '@expo/ui/swift-ui';
import { background, cornerRadius, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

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

const NowWidget = (props: NowWidgetProps, environment: WidgetEnvironment) => {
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
  const family = environment.widgetFamily;
  const highlight = props.badge === 'Сейчас';

  if (family === 'accessoryInline') {
    const line = `${props.badge}: ${props.title}${props.meta ? ` · ${props.meta}` : ''}`;
    return <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT)]}>{line}</Text>;
  }

  if (family === 'accessoryCircular') {
    return (
      <VStack alignment="center" spacing={2}>
        <Text modifiers={[font({ size: 16, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>
          {props.remainingCount > 0 ? String(props.remainingCount) : '—'}
        </Text>
        <Text modifiers={[font({ size: 9, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
          пар
        </Text>
      </VStack>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={3}>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>
          {props.badge}
        </Text>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>
          {props.title}
        </Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
          {props.meta}
          {props.place ? ` · ${props.place}` : ''}
        </Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 12 })]}>
      <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>
        {props.badge}
      </Text>
      <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(WIDGET_TEXT)]}>
        {props.title}
      </Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{props.meta}</Text>
      {props.place ? (
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{props.place}</Text>
      ) : null}
      <VStack
        alignment="leading"
        modifiers={[
          padding({ horizontal: 8, vertical: 6 }),
          background(highlight ? WIDGET_ACCENT_SOFT : 'rgba(0,0,0,0.04)'),
          cornerRadius(10),
        ]}>
        <Text modifiers={[font({ size: 10, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
          {props.todayLabel}
        </Text>
      </VStack>
    </VStack>
  );
};

export default createWidget<NowWidgetProps>('NowWidget', NowWidget, FALLBACK);