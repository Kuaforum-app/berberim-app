import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeStyles, useTheme } from '../../context/ThemeContext';
import { money } from '../../core/format';
import { radius, spacing } from '../../core/theme';

interface Props {
  total: number;
  completed: number;
  pending: number;
  earned: number;
  /** Onay bekleyene dokununca (İstekler) */
  onPending: () => void;
}

/** Bugün'ün en üstünde ince özet şeridi: randevu · bitti · onay bekleyen · kazanç (sahip: işletme, personel: kendisi). */
export function DayStats({ total, completed, pending, earned, onPending }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const cell = (value: string, label: string, color = colors.ink) => (
    <View style={s.cell}>
      <Text style={[s.value, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={s.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );

  return (
    <View style={s.wrap}>
      {cell(String(total), 'randevu')}
      {cell(String(completed), 'bitti')}
      {pending > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${pending} istek onay bekliyor`}
          accessibilityHint="İstekleri açar"
          onPress={onPending}
          style={({ pressed }) => [s.cell, s.pendingCell, { backgroundColor: colors.soft }, pressed && { opacity: 0.7 }]}
        >
          <Text style={[s.value, { color: colors.brand2 }]}>{pending}</Text>
          <Text style={[s.label, { color: colors.brand2 }]} numberOfLines={1}>
            onay bekl.
          </Text>
        </Pressable>
      ) : (
        cell('0', 'onay bekl.', colors.muted)
      )}
      {cell(money(earned), 'kazanç', colors.green)}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 52, paddingHorizontal: 4 },
  pendingCell: { borderRadius: radius.sm },
  value: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  label: { fontSize: 11, fontWeight: '600', color: colors.muted, marginTop: 1 },
}));
