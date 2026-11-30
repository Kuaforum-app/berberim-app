import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View, type ViewStyle } from 'react-native';

import { makeStyles, useTheme } from '../../context/ThemeContext';
import { HOUR_PX, type GridEvent, type GridLayout } from '../../core/calendarGrid';
import { radius, spacing } from '../../core/theme';
import type { Appointment, AppointmentStatus, TimeBlock } from '../../models/types';

interface DayGridProps {
  layout: GridLayout;
  /** Gece yarısından dakika; geçmiş gün 1440, ileri gün -1. */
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

const COL_LEFT = 60; // saat etiketlerinden sonra sütunun başladığı yer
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

/** Tek kişinin günü saat ızgarasında: randevular süresi kadar kutu, boş aralıklar "+ boş", şimdi çizgisi. */
export function DayGrid({ layout, nowMinutes, dateKey, onPressAppointment, onPressBlock, onPressGap, refreshing, onRefresh, header, footer }: DayGridProps) {
  const { colors } = useTheme();
  const s = useStyles();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [colW, setColW] = useState(0);
  const hours = (layout.endMin - layout.startMin) / 60;

  // Sıradaki: bitmemiş ilk onaylı randevu (devam eden dahil); yalnız bugün.
  const nextKey = useMemo(() => {
    if (nowMinutes < 0 || nowMinutes >= 1440) return null;
    return layout.events.find((e) => e.appointment?.status === 'CONFIRMED' && e.endMin > nowMinutes)?.key ?? null;
  }, [layout.events, nowMinutes]);

  // Gün değişince bir kez kaydır: bugünse şimdiye, değilse ilk olaya. (Dakikalık saat yenilemesi kaydırmaz.)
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
      return { box: { backgroundColor: colors.neutralSoft }, text: colors.muted, prefix: st === 'NO_SHOW' ? 'Gelmedi · ' : '' };
    }
    if (st === 'PENDING') {
      return { box: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.brand2, borderStyle: 'dashed' }, text: colors.brand2, prefix: 'Onay bekliyor · ' };
    }
    return { box: { backgroundColor: ev.key === nextKey ? colors.teal : colors.green }, text: colors.onBrand, prefix: '' };
  };

  const showNow = nowMinutes >= layout.startMin && nowMinutes <= layout.endMin;

  return (
    <ScrollView
      ref={scrollRef}
      style={s.scroll}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.green} />}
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
              const reason = block.reason || 'Kapalı';
              return (
                <Pressable
                  key={ev.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${range}, kapalı: ${reason}, düzenle`}
                  onPress={() => onPressBlock(block)}
                  style={({ pressed }) => [s.event, s.blockEvent, pos, pressed && { opacity: 0.8 }]}
                >
                  <Ionicons name="lock-closed" size={14} color={colors.muted} />
                  <Text numberOfLines={1} style={[s.small, { color: colors.muted, flex: 1 }]}>
                    {reason}
                  </Text>
                </Pressable>
              );
            }

            const a = ev.appointment!;
            const { box, text, prefix } = look(ev);
            const services = a.services.map((x) => x.name).join(' + ');
            const first = ev.key === nextKey ? `${toHm(ev.startMin)} · sıradaki` : range;
            return (
              <Pressable
                key={ev.key}
                accessibilityRole="button"
                accessibilityLabel={`${range}, ${a.customerName}, ${services}, ${STATUS_TR[a.status] ?? ''}`}
                onPress={() => onPressAppointment(a)}
                style={({ pressed }) => [s.event, box, pos, pressed && { opacity: 0.85 }]}
              >
                {height >= 52 ? (
                  <>
                    <Text numberOfLines={1} style={[s.tiny, { color: text }]}>{first}</Text>
                    <Text numberOfLines={1} style={[s.strong, { color: text }]}>{services}</Text>
                    <Text numberOfLines={1} style={[s.small, { color: text, fontWeight: '500' }]}>{`${prefix}${a.customerName}`}</Text>
                  </>
                ) : (
                  <Text numberOfLines={1} style={[s.small, { color: text }]}>{`${toHm(ev.startMin)} · ${prefix}${a.customerName}`}</Text>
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

const useStyles = makeStyles((colors) => ({
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg },
  grid: { marginTop: 10, position: 'relative' },
  hourLabel: { position: 'absolute', left: 0, width: 48, textAlign: 'right', fontSize: 11, fontWeight: '700', color: colors.muted },
  hourLine: { position: 'absolute', left: COL_LEFT, right: COL_RIGHT, height: 1, backgroundColor: colors.border },
  gap: {
    position: 'absolute',
    left: COL_LEFT,
    right: COL_RIGHT,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 10, // uzun boşlukta yazı başlangıç saatinin yanında kalsın
  },
  gapText: { fontSize: 13, fontWeight: '700', color: colors.green },
  event: { position: 'absolute', borderRadius: radius.sm, paddingVertical: 5, paddingHorizontal: 8, overflow: 'hidden', justifyContent: 'center' },
  blockEvent: { backgroundColor: colors.neutralSoft, flexDirection: 'row', alignItems: 'center', gap: 6 },
  tiny: { fontSize: 11, fontWeight: '600' },
  small: { fontSize: 12, fontWeight: '700' },
  strong: { fontSize: 13, fontWeight: '700' },
  now: { position: 'absolute', left: 8, right: COL_RIGHT, height: 14, flexDirection: 'row', alignItems: 'center', gap: 4 },
  nowText: { fontSize: 10, fontWeight: '800', color: colors.brand2, backgroundColor: colors.cream, paddingHorizontal: 2 },
  nowDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand2 },
  nowBar: { flex: 1, height: 2, backgroundColor: colors.brand2 },
}));
