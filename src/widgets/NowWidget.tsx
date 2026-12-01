import { Text, VStack } from '@expo/ui/swift-ui';
import { background, cornerRadius, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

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

const NowWidget = (props: NowWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const { WIDGET_ACCENT, WIDGET_ACCENT_SOFT, WIDGET_TEXT, WIDGET_TEXT_SECONDARY, WIDGET_SURFACE } =
    JSON.parse(
      '{"WIDGET_ACCENT":"#1B6B4A","WIDGET_ACCENT_SOFT":"#D8EFE4","WIDGET_TEXT":"#1B1B1F","WIDGET_TEXT_SECONDARY":"#60646C","WIDGET_SURFACE":"#FFFFFF","WIDGET_DIVIDER":"#E0E1E6"}',
    );
  const family = environment.widgetFamily;
  const accentCard = props.badge === 'Сейчас';

  if (family === 'accessoryInline') {
    const line = [props.badge, props.title, props.meta].filter(Boolean).join(' · ');
    return <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT)]}>{line}</Text>;
  }

  if (family === 'accessoryCircular') {
    return (
      <VStack alignment="center" spacing={1}>
        <Text modifiers={[font({ size: 18, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>
          {props.remainingCount > 0 ? String(props.remainingCount) : '—'}
        </Text>
        <Text modifiers={[font({ size: 8, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
          пар
        </Text>
      </VStack>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>{props.badge}</Text>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(WIDGET_TEXT)]}>
          {props.title}
        </Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>
          {[props.meta, props.place].filter(Boolean).join(' · ')}
        </Text>
      </VStack>
    );
  }

  return (
    <VStack
      alignment="leading"
      spacing={8}
      modifiers={[padding({ all: 16 }), background(WIDGET_SURFACE)]}>
      <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{props.todayLabel}</Text>
      <VStack
        alignment="leading"
        spacing={6}
        modifiers={[
          padding({ all: 12 }),
          background(accentCard ? WIDGET_ACCENT_SOFT : WIDGET_SURFACE),
          cornerRadius(14),
        ]}>
        <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(WIDGET_ACCENT)]}>{props.badge}</Text>
        <Text modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(WIDGET_TEXT)]}>{props.title}</Text>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{props.meta}</Text>
        {props.place ? (
          <Text modifiers={[font({ size: 11 }), foregroundStyle(WIDGET_TEXT_SECONDARY)]}>{props.place}</Text>
        ) : null}
        {props.remainingCount > 0 ? (
          <Text modifiers={[font({ size: 11, weight: 'medium' }), foregroundStyle(WIDGET_ACCENT)]}>
            {`Ещё ${props.remainingCount} ${props.remainingCount === 1 ? 'пара' : 'пары'}`}
          </Text>
        ) : null}
      </VStack>
    </VStack>
  );
};

export default createWidget<NowWidgetProps>('NowWidget', NowWidget, FALLBACK);