import { Column, Row, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  fillMaxSize,
  fillMaxWidth,
  padding,
  paddingAll,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { ScheduleWidgetProps, WidgetLesson } from '@/features/schedule/lib/schedule';

const ScheduleWidget = (props: ScheduleWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const themes = JSON.parse(
    '{"light":{"accent":"#1B6B4A","text":"#000000","textSecondary":"#60646C","surface":"#FFFFFF"},"dark":{"accent":"#7DDBB3","text":"#FFFFFF","textSecondary":"#B0B4BA","surface":"#000000"}}',
  );
  const scheme = (environment?.colorScheme ?? props.colorScheme) === 'dark' ? 'dark' : 'light';
  const colors = themes[scheme];
  const at = new Date();
  const nowMinutes = at.getHours() * 60 + at.getMinutes();

  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const windowed = (lessons: WidgetLesson[], limit: number) => {
    if (lessons.length <= limit) {
      return lessons;
    }
    const focus = lessons.findIndex((lesson) => toMinutes(lesson.end) > nowMinutes);
    if (focus < 0) {
      return lessons.slice(-limit);
    }
    const withPast = focus > 0 ? 1 : 0;
    const start = Math.max(0, Math.min(focus - withPast, lessons.length - limit));
    return lessons.slice(start, start + limit);
  };

  const todayRows = windowed(props.today, 5);
  const tomorrowRows = todayRows.length <= 3 ? props.tomorrow.slice(0, 2) : [];

  const lessonRow = (lesson: WidgetLesson, futureDay = false) => {
    const start = toMinutes(lesson.start);
    const end = toMinutes(lesson.end);
    const phase = futureDay ? 'upcoming' : end <= nowMinutes ? 'past' : start <= nowMinutes ? 'now' : 'upcoming';
    const timeColor = phase === 'now' ? colors.accent : phase === 'past' ? colors.textSecondary : colors.text;
    const nameColor = phase === 'past' ? colors.textSecondary : colors.text;
    return (
      <Row key={`${lesson.start}-${lesson.title}`} verticalAlignment="center" modifiers={[fillMaxWidth()]}>
        <Text
          color={timeColor}
          maxLines={1}
          modifiers={[width(42)]}
          style={{ fontSize: 12, fontWeight: '600', fontFamily: 'monospace' }}>
          {lesson.start}
        </Text>
        <Text
          color={nameColor}
          maxLines={1}
          overflow="ellipsis"
          modifiers={[fillMaxWidth()]}
          style={{ fontSize: 13, fontWeight: phase === 'now' ? '700' : '600' }}>
          {lesson.title}
        </Text>
      </Row>
    );
  };

  return (
    <Column
      verticalArrangement={{ spacedBy: 6 }}
      modifiers={[fillMaxSize(), background(colors.surface), paddingAll(12)]}>
      <Text color={colors.text} maxLines={1} overflow="ellipsis" style={{ fontSize: 14, fontWeight: '600' }}>
        {props.todayLabel}
      </Text>
      <Text color={colors.textSecondary} maxLines={1} overflow="ellipsis" style={{ fontSize: 11 }}>
        {props.weekLabel}
      </Text>

      {todayRows.length === 0 ? (
        <Text color={colors.textSecondary} style={{ fontSize: 13 }}>
          Пар нет
        </Text>
      ) : (
        todayRows.map((lesson) => lessonRow(lesson))
      )}

      {tomorrowRows.length > 0 ? (
        <Column verticalArrangement={{ spacedBy: 4 }}>
          <Text
            color={colors.text}
            modifiers={[padding(0, 8, 0, 0)]}
            style={{ fontSize: 12, fontWeight: '700' }}>
            {props.tomorrowLabel}
          </Text>
          {tomorrowRows.map((lesson) => lessonRow(lesson, true))}
        </Column>
      ) : null}
    </Column>
  );
};

export default createWidget<ScheduleWidgetProps>('ScheduleWidget', ScheduleWidget, {
  weekLabel: 'I неделя',
  todayLabel: 'Пн, 1 ноября',
  tomorrowLabel: 'Завтра',
  today: [],
  tomorrow: [],
  colorScheme: 'light',
  updatedAt: 0,
});
