import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeStyles } from '../../context/ThemeContext';
import { hm, money } from '../../core/format';
import { fonts, radius, spacing } from '../../core/theme';
import type { NextInfo } from '../../core/today';
import type { Appointment } from '../../models/types';

type Totals = {
  count: number;
  completedCount: number;
  remaining: number;
  noShowCount: number;
  completed: number;
  total: number;
};

type Props = {
  totals: Totals;
  next: NextInfo | null;
  closedToday: boolean;
  onOpen: (a: Appointment) => void;
  onComplete: (a: Appointment) => void;
};

export function TodayHeroCard({ totals, next, closedToday, onOpen, onComplete }: Props) {
  const s = useStyles();

  const progressPct = totals.total > 0
    ? Math.round((totals.completed / totals.total) * 100)
    : totals.count > 0
      ? Math.round((totals.completedCount / totals.count) * 100)
      : 0;
  const clampedPct = Math.min(100, Math.max(0, progressPct));

  return (
    <View style={s.hero}>
      {/* Üst iki sütun */}
      <View
        style={s.topRow}
        accessible
        accessibilityLabel={`Bugünkü kazanç ${money(totals.completed)}, ${totals.completedCount} / ${totals.count} randevu tamamlandı, ${totals.remaining} kaldı`}
      >
        {/* Sol: Kazanç */}
        <View style={{ flex: 1 }}>
          <Text style={s.label}>BUGÜNKÜ KAZANÇ</Text>
          <Text style={s.amount} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>
            {money(totals.completed)}
          </Text>
          <Text style={s.sub} numberOfLines={1}>
            {totals.total > 0 ? `${money(totals.total)} bekleniyor` : 'Henüz fiyatlı randevu yok'}
          </Text>
        </View>
        {/* Sağ: Randevu sayısı */}
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={s.label}>RANDEVU</Text>
          <Text style={s.count}>{totals.completedCount} / {totals.count}</Text>
          <Text style={s.sub}>{totals.remaining} randevu kaldı</Text>
        </View>
      </View>

      {/* İlerleme çubuğu */}
      <View style={s.track}>
        <View style={[s.fill, { width: `${clampedPct}%` }]} />
      </View>

      {/* Canlı şerit */}
      {!closedToday && next?.inProgress ? (
        <View style={s.liveRow}>
          <Pressable
            style={({ pressed }) => [s.liveLeft, pressed && { opacity: 0.78 }]}
            onPress={() => onOpen(next.appt)}
            accessibilityRole="button"
            accessibilityLabel={`${next.appt.customerName} randevusunu aç`}
          >
            <View style={s.liveDot} />
            <View style={{ flex: 1 }}>
              <Text style={s.liveName} numberOfLines={1}>
                {next.appt.customerName} · Şu an
              </Text>
              <Text style={s.liveDetail} numberOfLines={1}>
                {next.appt.services.map((x) => x.name).join(' + ')} · {hm(next.appt.startTime)}–{hm(next.appt.endTime)}
              </Text>
            </View>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.liveBtn, pressed && { opacity: 0.84 }]}
            onPress={() => onComplete(next.appt)}
            accessibilityRole="button"
            accessibilityLabel={`${next.appt.customerName} randevusunu tamamla`}
          >
            <Text style={s.liveBtnText}>Tamamla</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((_colors, { scheme }) => ({
  hero: {
    backgroundColor: scheme === 'dark' ? '#241B17' : '#231814',
    borderRadius: 22,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: scheme === 'dark' ? 'rgba(236, 188, 159, 0.28)' : 'rgba(236, 188, 159, 0.18)',
    shadowColor: '#180E0B',
    shadowOpacity: 0.32,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.md },
  label: { fontSize: 10.5, fontWeight: '700', letterSpacing: 1, color: '#CBB3A5' },
  amount: { fontFamily: fonts.displaySemi, fontSize: 28, color: '#F2C8AC', marginTop: 2 },
  sub: { fontSize: 12, color: '#BCA598', marginTop: 2 },
  count: { fontSize: 23, fontWeight: '700', color: '#FFFBF8', marginTop: 2, fontVariant: ['tabular-nums' as const] },
  track: { height: 4, borderRadius: 999, backgroundColor: 'rgba(255, 255, 255, 0.12)', marginTop: spacing.md, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#ECBC9F' },
  liveRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(236, 188, 159, 0.16)',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  liveLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#B9C98F' },
  liveName: { fontSize: 13.5, fontWeight: '700', color: '#FFFBF8' },
  liveDetail: { fontSize: 12, color: '#CBB5A8', marginTop: 1 },
  liveBtn: { backgroundColor: '#F0C4A6', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, minHeight: 34, alignItems: 'center', justifyContent: 'center' },
  liveBtnText: { fontSize: 12.5, fontWeight: '700', color: '#231814' },
}));
