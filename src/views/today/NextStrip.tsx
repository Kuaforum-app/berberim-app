import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { makeStyles, useTheme } from '../../context/ThemeContext';
import { hm, minutesText, money } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import type { NextInfo } from '../../core/today';
import type { Appointment } from '../../models/types';

/** Bugün'ün en üstündeki "Sıradaki" şeridi: iş arasında tek bakışta kim, kaçta, ne iş. */
export function NextStrip({ info, onOpen }: { info: NextInfo; onOpen: (a: Appointment) => void }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  if (!info) return <Text style={[typography.caption, s.none]}>Bugün başka randevun yok.</Text>;

  const { appt: a, inProgress, minutes } = info;
  const left = minutesText(minutes).toLocaleUpperCase('tr');
  const label = inProgress ? `ŞU AN · ${left} KALDI` : minutes <= 0 ? 'SIRADAKİ · ŞİMDİ' : `SIRADAKİ · ${left} SONRA`;
  const service = a.services.map((x) => x.name).join(' + ');
  const detail = [service, minutesText(a.durationMinutes), a.totalPrice > 0 ? money(a.totalPrice) : null].filter(Boolean).join(' · ');

  return (
    <View style={s.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label.toLocaleLowerCase('tr')}: ${hm(a.startTime)}, ${a.customerName}, ${detail}`}
        accessibilityHint="Randevu işlemlerini açar"
        onPress={() => onOpen(a)}
        style={({ pressed }) => [s.main, pressed && { opacity: 0.7 }]}
      >
        <Text style={s.label}>{label}</Text>
        <Text style={s.title} numberOfLines={1}>
          {hm(a.startTime)} <Text style={s.name}>{a.customerName}</Text>
        </Text>
        <Text style={typography.caption} numberOfLines={1}>
          {detail}
        </Text>
      </Pressable>
      {a.customerPhone ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Müşteriyi ara"
          onPress={() => void Linking.openURL(`tel:${a.customerPhone}`)}
          style={({ pressed }) => [s.call, { backgroundColor: colors.surface }, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="call" size={20} color={colors.tealInk} />
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  none: { marginHorizontal: spacing.lg, marginBottom: spacing.sm },
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.soft,
  },
  main: { flex: 1, gap: 2 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1, color: colors.tealInk },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  name: { fontSize: 20, fontWeight: '700', color: colors.ink },
  call: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
}));
