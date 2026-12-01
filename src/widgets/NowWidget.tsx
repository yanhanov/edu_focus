import { AccessoryWidgetBackground, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { NowWidgetProps } from '@/widgets/widget-props-types';

const FALLBACK: NowWidgetProps = {
  todayLabel: 'Сегодня',
  kind: 'empty',
  badge: 'Свободно',
  title: 'Откройте приложение',
  meta: '',
  place: '',
  remainingCount: 0,
  colorScheme: 'light',
  updatedAt: 0,
};

const NowWidget = (props: NowWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const themes = JSON.parse(
    '{"light":{"accent":"#1B6B4A","text":"#000000","textSecondary":"#60646C","surface":"#FFFFFF"},"dark":{"accent":"#7DDBB3","text":"#FFFFFF","textSecondary":"#B0B4BA","surface":"#000000"}}',
  );
  const family = environment.widgetFamily;
  const accessory =
    family === 'accessoryInline' ||
    family === 'accessoryCircular' ||
    family === 'accessoryRectangular' ||
    environment.widgetRenderingMode === 'vibrant' ||
    environment.widgetRenderingMode === 'accented';
  const scheme = (environment.colorScheme ?? props.colorScheme) === 'dark' ? 'dark' : 'light';
  const colors = themes[scheme];
  const primary = accessory ? { type: 'hierarchical', style: 'primary' } : colors.accent;
  const titleColor = accessory ? { type: 'hierarchical', style: 'primary' } : colors.text;
  const secondary = accessory ? { type: 'hierarchical', style: 'secondary' } : colors.textSecondary;

  const remainingWord = (() => {
    const count = props.remainingCount;
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) {
      return 'пара';
    }
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
      return 'пары';
    }
    return 'пар';
  })();

  if (family === 'accessoryInline') {
    const line = [props.badge, props.title].filter(Boolean).join(' · ');
    return (
      <Text modifiers={[font({ size: 12 }), foregroundStyle(secondary), widgetURL('edufocus://schedule')]}>
        {line}
      </Text>
    );
  }

  if (family === 'accessoryCircular') {
    return (
      <ZStack modifiers={[widgetURL('edufocus://schedule')]}>
        <AccessoryWidgetBackground />
        <VStack alignment="center" spacing={1}>
          <Text modifiers={[font({ size: 18, weight: 'bold' }), foregroundStyle(primary)]}>
            {props.remainingCount > 0 ? String(props.remainingCount) : '—'}
          </Text>
          <Text modifiers={[font({ size: 8, weight: 'semibold' }), foregroundStyle(secondary)]}>
            {props.remainingCount > 0 ? remainingWord : 'пар'}
          </Text>
        </VStack>
      </ZStack>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2} modifiers={[widgetURL('edufocus://schedule')]}>
        <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(primary)]}>{props.badge}</Text>
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(titleColor), lineLimit(1)]}>
          {props.title}
        </Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(secondary), lineLimit(1)]}>
          {props.meta || props.todayLabel}
        </Text>
      </VStack>
    );
  }

  const homeModifiers = [
    containerBackground(colors.surface, 'widget'),
    widgetURL('edufocus://schedule'),
    frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
  ];

  if (props.kind === 'empty') {
    return (
      <VStack alignment="leading" spacing={6} modifiers={homeModifiers}>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(secondary)]}>{props.todayLabel}</Text>
        <Text modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(titleColor)]}>{props.title}</Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={6} modifiers={homeModifiers}>
      <Text modifiers={[font({ size: 11 }), foregroundStyle(secondary)]}>{props.todayLabel}</Text>
      <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(primary)]}>{props.badge}</Text>
      <Text
        modifiers={[
          font({ size: 17, weight: 'bold' }),
          foregroundStyle(titleColor),
          lineLimit(2),
        ]}>
        {props.title}
      </Text>
      {props.meta ? (
        <Text modifiers={[font({ size: 12 }), foregroundStyle(secondary), lineLimit(1)]}>{props.meta}</Text>
      ) : null}
    </VStack>
  );
};

export default createWidget<NowWidgetProps>('NowWidget', NowWidget, FALLBACK);
