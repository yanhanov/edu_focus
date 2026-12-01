import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, padding, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import type { ScheduleWidgetProps, WidgetLesson } from '@/features/schedule/lib/schedule';

const ScheduleWidget = (props: ScheduleWidgetProps) => {
  'widget';
  const {
    WIDGET_ACCENT,
    WIDGET_ACCENT_SOFT,
    WIDGET_SURFACE,
    WIDGET_TEXT,
    WIDGET_TEXT_SECONDARY,
  } = JSON.parse(
    '{"WIDGET_ACCENT":"#1B6B4A","WIDGET_ACCENT_SOFT":"#D8EFE4","WIDGET_TEXT":"#1B1B1F","WIDGET_TEXT_SECONDARY":"#60646C","WIDGET_SURFACE":"#FFFFFF","WIDGET_DIVIDER":"#E0E1E6"}',
  );

  const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const resolveNow = (today: WidgetLesson[], at = new Date()) => {
    const nowMinutes = at.getHours() * 60 + at.getMinutes();
    const current = today.find(
      (l) => toMinutes(l.start) <= nowMinutes && nowMinutes < toMinutes(l.end),
    );
    const next = today.find((l) => toMinutes(l.start) > nowMinutes);

    if (current) {
      return {
        badge: 'Сейчас',
        title: current.title,
        meta: `${current.start}–${current.end}`,
        place: current.place,
      };
    }
    if (next) {
      const beforeFirst = today.length > 0 && nowMinutes < toMinutes(today[0]!.start);
      return {
        badge: beforeFirst ? 'Скоро' : 'Дальше',
        title: next.title,
        meta: `${beforeFirst ? 'в' : 'с'} ${next.start}`,
        place: next.place,
      };
    }
    return {
      badge: 'Сегодня',
      title: today.length === 0 ? 'Пар нет' : 'Свободно',
      meta: today.length === 0 ? 'Занятий нет' : 'Пары закончились',
      place: '',
    };
  };

  const now = resolveNow(props.today);
  const tomorrow = props.tomorrow.slice(0, 3);

  return (
    <Column
      modifiers={[fillMaxSize(), background(WIDGET_SURFACE), paddingAll(16), cornerRadius(24)]}>
      <Text color={WIDGET_TEXT} style={{ fontSize: 14, fontWeight: '600' }}>
        {props.todayLabel}
      </Text>
      <Text color={WIDGET_TEXT_SECONDARY} modifiers={[padding(0, 0, 10, 0)]} style={{ fontSize: 11 }}>
        {props.weekLabel}
      </Text>

      <Column modifiers={[background(WIDGET_ACCENT_SOFT), cornerRadius(14), paddingAll(12)]}>
        <Text color={WIDGET_ACCENT} style={{ fontSize: 10, fontWeight: '700' }}>
          {now.badge}
        </Text>
        <Text color={WIDGET_TEXT} maxLines={2} style={{ fontSize: 16, fontWeight: '700', lineHeight: 20 }}>
          {now.title}
        </Text>
        <Text color={WIDGET_TEXT_SECONDARY} style={{ fontSize: 12 }}>
          {now.meta}
        </Text>
        {now.place ? (
          <Text color={WIDGET_TEXT_SECONDARY} maxLines={1} style={{ fontSize: 11 }}>
            {now.place}
          </Text>
        ) : null}
      </Column>

      <Text color={WIDGET_TEXT} modifiers={[padding(0, 14, 0, 0)]} style={{ fontSize: 12, fontWeight: '700' }}>
        {props.tomorrowLabel}
      </Text>
      {tomorrow.length === 0 ? (
        <Text color={WIDGET_TEXT_SECONDARY} style={{ fontSize: 12 }}>
          Пар нет
        </Text>
      ) : (
        tomorrow.map((lesson) => (
          <Text
            key={`${lesson.start}-${lesson.title}`}
            color={WIDGET_TEXT_SECONDARY}
            maxLines={1}
            style={{ fontSize: 12 }}>
            {`${lesson.start}  ${lesson.title}`}
          </Text>
        ))
      )}
    </Column>
  );
};

export default createWidget<ScheduleWidgetProps>('ScheduleWidget', ScheduleWidget, {
  weekLabel: 'I неделя',
  todayLabel: 'Пн, 1 ноября',
  tomorrowLabel: 'Завтра',
  today: [],
  tomorrow: [],
  updatedAt: 0,
});