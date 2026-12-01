import { AccessoryWidgetBackground, HStack, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  kerning,
  lineLimit,
  monospacedDigit,
  padding,
  shapes,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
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

  if (family === 'accessoryInline') {
    const line = [props.badge, props.start, props.title, props.homework === 'todo' ? 'ДЗ' : '']
      .filter(Boolean)
      .join(' · ');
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
          <Text modifiers={[font({ size: 16, weight: 'bold', design: 'monospaced' }), foregroundStyle(primary)]}>
            {props.start ? props.start.slice(0, 5) : '—'}
          </Text>
          <Text modifiers={[font({ size: 8, weight: 'semibold' }), foregroundStyle(secondary)]}>
            {props.homework === 'todo' ? 'ДЗ' : props.badge}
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
        <Text modifiers={[font({ size: 11 }), foregroundStyle(secondary)]}>
          {[props.start, props.homework === 'todo' ? 'ДЗ' : props.place].filter(Boolean).join(' · ')}
        </Text>
      </VStack>
    );
  }

  const chip = (
    <Text
      modifiers={[
        font({ size: 9, weight: 'bold' }),
        foregroundStyle(colors.accent),
        padding({ horizontal: 6, vertical: 2 }),
        background(colors.accentSoft, shapes.capsule()),
      ]}>
      ДЗ
    </Text>
  );

  return (
    <VStack
      alignment="leading"
      spacing={6}
      modifiers={[
        containerBackground(colors.surface, 'widget'),
        widgetURL('edufocus://schedule'),
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
      ]}>
      <HStack spacing={8} alignment="center">
        <Text
          modifiers={[
            font({ size: 11, weight: 'bold' }),
            kerning(0.8),
            foregroundStyle(colors.accent),
          ]}>
          {props.badge.toUpperCase()}
        </Text>
        <Spacer />
        {props.homework === 'todo' ? chip : null}
      </HStack>

      {props.start ? (
        <Text
          modifiers={[
            font({ size: 28, weight: 'bold', design: 'monospaced' }),
            monospacedDigit(),
            foregroundStyle(colors.text),
          ]}>
          {props.start}
        </Text>
      ) : null}

      <Text modifiers={[font({ size: 16, weight: 'bold' }), foregroundStyle(titleColor), lineLimit(2)]}>
        {props.title}
      </Text>
      {props.place ? (
        <Text modifiers={[font({ size: 12 }), foregroundStyle(secondary), lineLimit(1)]}>{props.place}</Text>
      ) : null}
    </VStack>
  );
};

export default createWidget<NowWidgetProps>('NowWidget', NowWidget, FALLBACK);
