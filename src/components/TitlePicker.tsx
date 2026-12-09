import React from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '../context/ThemeContext';
import { spacing } from '../core/theme';
import { titleOptions } from '../core/staffTitles';
import { Chip } from './ui';

/** Ünvan seçimi: hazır listeden tek seçim; aynı çipe tekrar basmak seçimi kaldırır. */
export function TitlePicker({ label, value, onChange, isOwner }: { label: string; value: string; onChange: (v: string) => void; isOwner: boolean }) {
  const { typography } = useTheme();
  const options = titleOptions(isOwner);
  // Listede olmayan eski ünvan seçili görünür; başka çipe basınca kaybolur
  const shown = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <View style={{ gap: 6 }}>
      <Text style={typography.label}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {shown.map((t) => (
          <Chip key={t} label={t} selected={value === t} onPress={() => onChange(value === t ? '' : t)} />
        ))}
      </View>
    </View>
  );
}
