import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  kerning,
  layoutPriority,
  lineLimit,
  monospacedDigit,
  padding,
  shapes,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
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
  const scheme = (environment.colorScheme ?? props.colorScheme) === 'dark' ? 'dark' : 'light';
  const colors = themes[scheme];
  const small = environment.widgetFamily === 'systemSmall';
  const items = props.items.slice(0, small ? 0 : 4);

  const homeModifiers = [
    containerBackground(colors.surface, 'widget'),
    widgetURL('edufocus://homework'),
    frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
  ];

  const chip = (label: string) => (
    <Text
      modifiers={[
        font({ size: 9, weight: 'bold' }),
        foregroundStyle(colors.accent),
        padding({ horizontal: 6, vertical: 2 }),
        background(colors.accentSoft, shapes.capsule()),
      ]}>
      {label}
    </Text>
  );

  return (
    <VStack alignment="leading" spacing={small ? 8 : 10} modifiers={homeModifiers}>
      <HStack spacing={8} alignment="center">
        <Text
          modifiers={[
            font({ size: 11, weight: 'bold' }),
            kerning(0.8),
            foregroundStyle(colors.accent),
          ]}>
          ДЗ
        </Text>
        <Text modifiers={[font({ size: 11, weight: 'medium' }), foregroundStyle(colors.textSecondary)]}>
          {props.dayLabel}
        </Text>
        <Spacer />
        {props.pendingCount > 0 ? chip(String(props.pendingCount)) : null}
      </HStack>

      {small ? (
        <VStack alignment="leading" spacing={4}>
          <Text modifiers={[font({ size: 34, weight: 'bold' }), foregroundStyle(colors.text)]}>
            {props.pendingCount > 0 ? String(props.pendingCount) : '0'}
          </Text>
          <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(colors.textSecondary)]}>
            {props.pendingCount > 0 ? 'осталось' : 'всё закрыто'}
          </Text>
        </VStack>
      ) : items.length === 0 ? (
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(colors.text)]}>
          ДЗ нет
        </Text>
      ) : (
        items.map((item) => (
          <HStack key={`${item.subject}:${item.time}`} spacing={8} alignment="center">
            <Text
              modifiers={[
                font({ size: 12, weight: 'semibold', design: 'monospaced' }),
                monospacedDigit(),
                foregroundStyle(colors.textSecondary),
                frame({ width: 40, alignment: 'leading' }),
              ]}>
              {item.time}
            </Text>
            <Text
              modifiers={[
                font({ size: 13, weight: 'medium' }),
                foregroundStyle(colors.text),
                lineLimit(1),
                layoutPriority(1),
              ]}>
              {item.subject}
            </Text>
            <Spacer />
            {chip('ДЗ')}
          </HStack>
        ))
      )}
    </VStack>
  );
};

export default createWidget<HomeworkWidgetProps>('HomeworkWidget', HomeworkWidget, FALLBACK);
