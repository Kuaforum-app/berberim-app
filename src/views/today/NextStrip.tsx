import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Linking, Pressable, Text, View, StyleSheet } from 'react-native';

import { makeStyles, useTheme } from '../../context/ThemeContext';
import { hm, minutesText, money } from '../../core/format';
import { spacing, radius } from '../../core/theme';
import type { NextInfo } from '../../core/today';
import type { Appointment } from '../../models/types';
import { Card } from '../../components/ui';

/** Bugün'ün en üstündeki "Sıradaki" şeridi: iş arasında tek bakışta kim, kaçta, ne iş. */
export function NextStrip({ info, onOpen }: { info: NextInfo; onOpen: (a: Appointment) => void }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  if (!info) return <Text style={[typography.caption, s.none]}>Bugün başka randevun yok.</Text>;

  const { appt: a, inProgress, minutes } = info;
  const left = minutesText(minutes).toLocaleUpperCase('tr');
  const label = inProgress ? `● Şu An · ${left} KALDI` : minutes <= 0 ? 'SIRADAKİ · ŞİMDİ' : `SIRADAKİ · ${left} SONRA`;
  const service = a.services.map((x) => x.name).join(' + ');
  const detail = [service, minutesText(a.durationMinutes), a.totalPrice > 0 ? money(a.totalPrice) : null].filter(Boolean).join(' · ');

  return (
    <View style={s.wrap}>
      <Card
        style={{ ...s.card, borderLeftWidth: 3, borderLeftColor: colors.brand2 }}
        onPress={() => onOpen(a)}
        a11yLabel={`${label.toLocaleLowerCase('tr')}: ${hm(a.startTime)}, ${a.customerName}, ${detail}`}
      >
        <View style={s.main}>
          <Text style={[typography.eyebrow, { color: colors.brand2 }]}>{label}</Text>
          <View style={s.infoRow}>
            <View style={s.leftCol}>
              <Text style={typography.valueLg}>{hm(a.startTime)}</Text>
              <Text style={typography.heading} numberOfLines={1}>{a.customerName}</Text>
              <Text style={typography.caption} numberOfLines={1}>{detail}</Text>
            </View>
            {a.customerPhone ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${a.customerName} ara`}
                onPress={() => void Linking.openURL(`tel:${a.customerPhone}`)}
                style={({ pressed }) => [s.callBtn, { backgroundColor: colors.surface }, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name="call-outline" size={20} color={colors.ink} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </Card>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  none: { marginHorizontal: spacing.lg, marginBottom: spacing.sm },
  wrap: { marginHorizontal: spacing.lg },
  card: { padding: spacing.md, backgroundColor: colors.soft, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border },
  main: { gap: spacing.xs },
  infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  leftCol: { flex: 1, gap: 2 },
  callBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  actionBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
}));
