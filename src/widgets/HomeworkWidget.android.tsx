import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, fillMaxWidth, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { HomeworkWidgetProps } from '@/widgets/widget-props-types';

const FALLBACK: HomeworkWidgetProps = {
  todayLabel: 'Сегодня',
  pendingCount: 0,
  doneCount: 0,
  lessonCount: 0,
  items: [],
  colorScheme: 'light',
  updatedAt: 0,
};

const HomeworkWidget = (props: HomeworkWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const themes = JSON.parse(
    '{"light":{"accent":"#1B6B4A","text":"#000000","textSecondary":"#60646C","surface":"#FFFFFF"},"dark":{"accent":"#7DDBB3","text":"#FFFFFF","textSecondary":"#B0B4BA","surface":"#000000"}}',
  );
  const scheme = (environment?.colorScheme ?? props.colorScheme) === 'dark' ? 'dark' : 'light';
  const colors = themes[scheme];
  const items = props.items.slice(0, 4);

  return (
    <Column
      verticalArrangement={{ spacedBy: 8 }}
      modifiers={[fillMaxSize(), background(colors.surface), paddingAll(12)]}>
      <Column verticalArrangement={{ spacedBy: 2 }}>
        <Text color={colors.text} style={{ fontSize: 14, fontWeight: '600' }}>
          Домашка
        </Text>
        <Text color={colors.textSecondary} maxLines={1} overflow="ellipsis" style={{ fontSize: 11 }}>
          {props.todayLabel}
        </Text>
      </Column>

      {items.length === 0 ? (
        <Text color={colors.textSecondary} style={{ fontSize: 13 }}>
          Записей на сегодня нет
        </Text>
      ) : (
        items.map((item) => (
          <Column key={`${item.subject}:${item.time}`} verticalArrangement={{ spacedBy: 2 }}>
            <Text
              color={item.status === 'done' ? colors.textSecondary : colors.text}
              maxLines={1}
              overflow="ellipsis"
              modifiers={[fillMaxWidth()]}
              style={{ fontSize: 13, fontWeight: '600' }}>
              {item.subject}
            </Text>
            <Text
              color={colors.textSecondary}
              maxLines={1}
              overflow="ellipsis"
              modifiers={[fillMaxWidth()]}
              style={{ fontSize: 11 }}>
              {item.preview || item.time}
            </Text>
          </Column>
        ))
      )}
    </Column>
  );
};

export default createWidget<HomeworkWidgetProps>('HomeworkWidget', HomeworkWidget, FALLBACK);
