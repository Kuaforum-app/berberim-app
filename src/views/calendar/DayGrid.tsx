import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View, type ViewStyle } from 'react-native';

import { makeStyles, useTheme } from '../../context/ThemeContext';
import { HOUR_PX, type GridEvent, type GridLayout } from '../../core/calendarGrid';
import { blockLabel, statusPrefix } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import type { Appointment, AppointmentStatus, TimeBlock } from '../../models/types';

interface DayGridProps {
  layout: GridLayout;
  nowMinutes: number;
  dateKey: string;
  onPressAppointment: (a: Appointment) => void;
  onPressBlock: (b: TimeBlock) => void;
  onPressGap: (start: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
  header: React.ReactNode;
  footer: React.ReactNode;
}

const COL_LEFT = 60;
const COL_RIGHT = 12;
const LANE_GAP = 4;

const toHm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const yOf = (min: number, layout: GridLayout) => ((min - layout.startMin) / 60) * HOUR_PX;

const STATUS_TR: Partial<Record<AppointmentStatus, string>> = {
  PENDING: 'onay bekliyor',
  CONFIRMED: 'onaylı',
  COMPLETED: 'tamamlandı',
  NO_SHOW: 'gelmedi',
};

export function DayGrid({ layout, nowMinutes, dateKey, onPressAppointment, onPressBlock, onPressGap, refreshing, onRefresh, header, footer }: DayGridProps) {
  const { colors, typography, scheme } = useTheme();
  const s = useStyles();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [colW, setColW] = useState(0);
  const hours = (layout.endMin - layout.startMin) / 60;

  const nextKey = useMemo(() => {
    if (nowMinutes < 0 || nowMinutes >= 1440) return null;
    return layout.events.find((e) => e.appointment?.status === 'CONFIRMED' && e.endMin > nowMinutes)?.key ?? null;
  }, [layout.events, nowMinutes]);

  const targetRef = useRef(0);
  useEffect(() => {
    targetRef.current = nowMinutes >= 0 && nowMinutes < 1440 ? nowMinutes : (layout.events[0]?.startMin ?? layout.startMin);
  });
  useEffect(() => {
    const y = Math.max(0, yOf(targetRef.current - 30, layout));
    const id = requestAnimationFrame(() => scrollRef.current?.scrollTo({ y, animated: false }));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, layout.startMin]);

  const look = (ev: GridEvent): { box: ViewStyle; text: string; prefix: string } => {
    const st = ev.appointment?.status;
    if (ev.endMin <= nowMinutes || st === 'COMPLETED' || st === 'NO_SHOW') {
      return { box: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, opacity: 0.62 }, text: colors.muted, prefix: st ? statusPrefix(st) : '' };
    }
    if (st === 'PENDING' && ev.appointment?.proposedStartTime) {
      return { box: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed' }, text: colors.muted, prefix: 'Müşteri yanıtı bekleniyor · ' };
    }
    if (st === 'PENDING') {
      return { box: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.pending, borderStyle: 'dashed' }, text: colors.pending, prefix: 'Onay bekliyor · ' };
    }
    if (ev.key === nextKey) {
      return { box: { backgroundColor: scheme === 'dark' ? '#2C201B' : '#231814', borderWidth: 1, borderColor: 'rgba(236, 188, 159, 0.42)' }, text: '#FFFBF8', prefix: '' };
    }
    return { box: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }, text: colors.ink, prefix: '' };
  };

  const showNow = nowMinutes >= layout.startMin && nowMinutes <= layout.endMin;

  return (
    <ScrollView
      ref={scrollRef}
      style={s.scroll}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand2} />}
      showsVerticalScrollIndicator={false}
    >
      {header}
      <View style={[s.grid, { height: hours * HOUR_PX + 16 }]} onLayout={(e) => setColW(Math.max(0, e.nativeEvent.layout.width - COL_LEFT - COL_RIGHT))}>
        {Array.from({ length: hours + 1 }, (_, i) => (
          <React.Fragment key={i}>
            <Text style={[s.hourLabel, { top: i * HOUR_PX - 7 }]}>{toHm(layout.startMin + i * 60)}</Text>
            <View style={[s.hourLine, { top: i * HOUR_PX }]} />
          </React.Fragment>
        ))}

        {layout.gaps.map((g) => {
          const top = yOf(toMin(g.start), layout) + 2;
          const height = Math.max(28, yOf(toMin(g.end), layout) - top - 2);
          return (
            <Pressable
              key={`g${g.start}`}
              accessibilityRole="button"
              accessibilityLabel={`${g.start} – ${g.end} boş, randevu ekle`}
              onPress={() => onPressGap(g.start)}
              style={({ pressed }) => [s.gap, { top, height }, pressed && { backgroundColor: colors.neutralSoft }]}
            >
              <Text style={s.gapText}>{`+ ${g.start} boş`}</Text>
            </Pressable>
          );
        })}

        {colW > 0 &&
          layout.events.map((ev) => {
            const top = yOf(ev.startMin, layout) + 2;
            const height = Math.max(28, ((ev.endMin - ev.startMin) / 60) * HOUR_PX - 4);
            const laneW = colW / ev.lanes;
            const pos: ViewStyle = { top, height, left: COL_LEFT + ev.lane * laneW, width: laneW - (ev.lanes > 1 ? LANE_GAP : 0) };
            const range = `${toHm(ev.startMin)} – ${toHm(ev.endMin)}`;

            if (ev.block) {
              const block = ev.block;
              const label = blockLabel(block.reason);
              return (
                <Pressable
                  key={ev.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${range}, ${label}, düzenle`}
                  onPress={() => onPressBlock(block)}
                  style={({ pressed }) => [s.event, s.blockEvent, pos, pressed && { opacity: 0.8 }]}
                >
                  <Ionicons name="cafe-outline" size={14} color={colors.muted} />
                  <Text numberOfLines={1} style={[s.blockText, { color: colors.muted, flex: 1 }]}>{label}</Text>
                </Pressable>
              );
            }

            const a = ev.appointment!;
            const { box, text, prefix } = look(ev);
            const services = a.services.map((x) => x.name).join(' + ');
            const first = ev.key === nextKey ? `${toHm(ev.startMin)} · sıradaki` : range;
            const isPast = ev.endMin <= nowMinutes || a.status === 'COMPLETED' || a.status === 'NO_SHOW';
            const isPending = a.status === 'PENDING' && !a.proposedStartTime;
            const isNext = ev.key === nextKey;

            let stripeColor = colors.brand2;
            if (isPast) stripeColor = colors.done;
            else if (a.status === 'PENDING' && a.proposedStartTime) stripeColor = colors.border;
            else if (isPending) stripeColor = colors.pending;
            else if (isNext) stripeColor = '#ECBC9F';

            return (
              <Pressable
                key={ev.key}
                accessibilityRole="button"
                accessibilityLabel={`${range}, ${a.customerName}, ${services}, ${STATUS_TR[a.status] ?? ''}`}
                onPress={() => onPressAppointment(a)}
                style={({ pressed }) => [s.event, box, pos, { borderLeftWidth: 3.5, borderLeftColor: stripeColor }, pressed && { opacity: 0.85 }]}
              >
                {height >= 56 ? (
                  <>
                    <Text numberOfLines={1} style={[typography.valueSm, { color: ev.key === nextKey ? '#F2C8AC' : text }]}>{first}</Text>
                    <Text numberOfLines={1} style={[typography.subtitle, { color: text }]}>{services}</Text>
                    <Text numberOfLines={1} style={[typography.caption, { color: text }]}>{`${prefix}${a.customerName}`}</Text>
                  </>
                ) : (
                  <Text numberOfLines={1} style={[typography.caption, { color: text }]}>{`${toHm(ev.startMin)} · ${prefix}${a.customerName}`}</Text>
                )}
              </Pressable>
            );
          })}

        {showNow ? (
          <View pointerEvents="none" style={[s.now, { top: yOf(nowMinutes, layout) - 7 }]}>
            <Text style={s.nowText}>{toHm(nowMinutes)}</Text>
            <View style={s.nowDot} />
            <View style={s.nowBar} />
          </View>
        ) : null}
      </View>
      <View style={{ marginTop: spacing.lg }}>{footer}</View>
      <View style={{ height: 72 }} />
    </ScrollView>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg },
  grid: { marginTop: spacing.md, position: 'relative' },
  hourLabel: { position: 'absolute', left: 0, width: 48, textAlign: 'right', ...typography.eyebrow, color: colors.muted },
  hourLine: { position: 'absolute', left: COL_LEFT, right: COL_RIGHT, height: 1, backgroundColor: colors.border },
  gap: {
    position: 'absolute',
    left: COL_LEFT,
    right: COL_RIGHT,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 10,
  },
  gapText: { ...typography.caption, color: colors.muted },
  event: { position: 'absolute', borderRadius: radius.lg, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, overflow: 'hidden', justifyContent: 'center' },
  blockEvent: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderLeftWidth: 3.5,
    borderLeftColor: colors.muted,
    backgroundColor: colors.soft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  blockText: { ...typography.caption },
  now: { position: 'absolute', left: 8, right: COL_RIGHT, height: 14, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  nowText: { ...typography.eyebrow, color: colors.brand2, backgroundColor: colors.cream, paddingHorizontal: 2 },
  nowDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand2 },
  nowBar: { flex: 1, height: 2, backgroundColor: colors.brand2 },
}));
