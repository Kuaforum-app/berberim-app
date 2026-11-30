import React from 'react';
import { Text, View } from 'react-native';

import { type ThemePreference, useTheme } from '../context/ThemeContext';
import { spacing } from '../core/theme';
import { Chip } from './ui';

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
  { value: 'system', label: 'Telefona uy' },
];

/** Menüdeki GÖRÜNÜM bölümü (başlık menüde): açık / koyu / telefonun ayarı. Seçim bu telefonda saklanır. */
export function ThemePicker() {
  const { preference, setPreference, typography } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {OPTIONS.map((o) => (
          <Chip key={o.value} label={o.label} selected={preference === o.value} onPress={() => setPreference(o.value)} />
        ))}
      </View>
      <Text style={typography.caption}>Koyu mod akşam ve loş salonda gözü yormaz.</Text>
    </View>
  );
}
