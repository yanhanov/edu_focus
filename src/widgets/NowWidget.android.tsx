import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, fillMaxWidth, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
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
  const scheme = (environment?.colorScheme ?? props.colorScheme) === 'dark' ? 'dark' : 'light';
  const colors = themes[scheme];

  if (props.kind === 'empty') {
    return (
      <Column
        verticalArrangement={{ spacedBy: 6 }}
        modifiers={[fillMaxSize(), background(colors.surface), paddingAll(12)]}>
        <Text color={colors.textSecondary} style={{ fontSize: 11 }}>
          {props.todayLabel}
        </Text>
        <Text color={colors.text} maxLines={2} overflow="ellipsis" style={{ fontSize: 17, fontWeight: '700' }}>
          {props.title}
        </Text>
      </Column>
    );
  }

  return (
    <Column
      verticalArrangement={{ spacedBy: 6 }}
      modifiers={[fillMaxSize(), background(colors.surface), paddingAll(12)]}>
      <Text color={colors.textSecondary} style={{ fontSize: 11 }}>
        {props.todayLabel}
      </Text>
      <Text color={colors.accent} style={{ fontSize: 10, fontWeight: '700' }}>
        {props.badge}
      </Text>
      <Text
        color={colors.text}
        maxLines={2}
        overflow="ellipsis"
        modifiers={[fillMaxWidth()]}
        style={{ fontSize: 17, fontWeight: '700', lineHeight: 21 }}>
        {props.title}
      </Text>
      {props.meta ? (
        <Text color={colors.textSecondary} maxLines={1} overflow="ellipsis" style={{ fontSize: 12 }}>
          {props.meta}
        </Text>
      ) : null}
    </Column>
  );
};

export default createWidget<NowWidgetProps>('NowWidget', NowWidget, FALLBACK);
