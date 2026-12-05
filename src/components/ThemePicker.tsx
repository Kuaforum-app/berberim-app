import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeStyles, type ThemePreference, useTheme } from '../context/ThemeContext';
import { radius, spacing } from '../core/theme';

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
];

/** Menüdeki GÖRÜNÜM bölümü (başlık menüde): açık / koyu / telefonun ayarı. Seçim bu telefonda saklanır. */
export function ThemePicker() {
  const { colors, preference, setPreference, typography } = useTheme();
  const s = useStyles();
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {OPTIONS.map((o) => {
          const selected = preference === o.value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setPreference(o.value)}
              style={({ pressed }) => [s.chip, selected && s.chipOn, pressed && !selected && { backgroundColor: colors.soft }]}
            >
              <Text style={[typography.caption, s.chipText, selected && s.chipTextOn]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={typography.caption}>Koyu mod akşam ve loş salonda gözü yormaz.</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.brand2, borderColor: colors.brand2 },
  chipText: { fontWeight: '600', color: colors.ink },
  chipTextOn: { color: colors.onBrand },
}));
