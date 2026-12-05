import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { COUNTRIES, composePhone, formatNational, parsePhone, type Country } from '../core/phone';
import { radius, spacing } from '../core/theme';

/**
 * Telefon alanı: solda ülke kodu seçici (varsayılan 🇹🇷 +90), sağda yazarken biçimlenen numara (5XX XXX XX XX).
 * value / onChangeText: "+90 5XX XXX XX XX" biçiminde tam numara (boşsa "").
 */
export function PhoneField({
  label,
  value,
  onChangeText,
  error,
  hint,
  landline = false,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string;
  hint?: string;
  /** Sabit hat da kabul edilir mi (işletme telefonu: 216 123 45 67) */
  landline?: boolean;
}) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const parsed = useMemo(() => parsePhone(value), [value]);
  const [country, setCountry] = useState<Country>(parsed.country);
  const [open, setOpen] = useState(false);

  // Dışarıdan farklı ülkelı bir değer gelirse (kayıtlı profil yüklenince) seçiciyi güncelle
  useEffect(() => {
    if (value && parsed.country.iso !== country.iso) setCountry(parsed.country);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const digits = parsed.country.iso === country.iso ? parsed.digits : '';
  const placeholder = country.iso === 'TR' ? (landline ? '5XX XXX XX XX / 216 123 45 67' : '5XX XXX XX XX') : formatNational(country, '1234567890');

  const change = (text: string) => {
    let d = text.replace(/\D/g, '');
    // TR'de başa yazılan 0 ya da 90'ı at (0553… / 90553… yapıştırılırsa)
    if (country.iso === 'TR') {
      if (d.startsWith('90') && d.length > 10) d = d.slice(2);
      if (d.startsWith('0')) d = d.slice(1);
    }
    onChangeText(composePhone(country, d.slice(0, country.max)));
  };

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.row, error ? { borderColor: colors.danger } : null]}>
        <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={s.cc} accessibilityLabel="Ülke kodu seç" hitSlop={4}>
          <Text style={s.flag}>{country.flag}</Text>
          <Text style={s.ccText}>+{country.code}</Text>
          <Ionicons name="chevron-down-outline" size={16} color={colors.muted} />
        </Pressable>
        <TextInput
          style={s.input}
          value={formatNational(country, digits)}
          onChangeText={change}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          maxLength={country.max + Math.ceil(country.max / 2)}
        />
      </View>
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={typography.caption}>{hint}</Text> : null}

      <CountryPicker
        visible={open}
        selected={country}
        onClose={() => setOpen(false)}
        onPick={(c) => {
          setCountry(c);
          setOpen(false);
          onChangeText(composePhone(c, digits));
        }}
      />
    </View>
  );
}

function CountryPicker({ visible, selected, onPick, onClose }: { visible: boolean; selected: Country; onPick: (c: Country) => void; onClose: () => void }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const list = COUNTRIES.filter((c) => !q.trim() || c.name.toLocaleLowerCase('tr').includes(q.trim().toLocaleLowerCase('tr')) || c.code.includes(q.replace(/\D/g, '') || '§'));
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <View style={s.sheetHead}>
          <Text style={typography.heading}>Ülke kodu</Text>
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={10} accessibilityLabel="Kapat">
            <Ionicons name="close-outline" size={24} color={colors.ink} />
          </Pressable>
        </View>
        <TextInput style={s.search} value={q} onChangeText={setQ} placeholder="Ülke ya da kod ara" placeholderTextColor={colors.placeholder} />
        <FlatList
          data={list}
          keyExtractor={(c) => c.iso}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable accessibilityRole="button" onPress={() => onPick(item)} style={[s.item, item.iso === selected.iso && { backgroundColor: colors.soft }]}>
              <Text style={s.flag}>{item.flag}</Text>
              <Text style={[typography.body, { flex: 1 }]}>{item.name}</Text>
              <Text style={[typography.subtitle, { color: colors.muted }]}>+{item.code}</Text>
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  label: { ...typography.eyebrow },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, overflow: 'hidden', minHeight: 48 },
  cc: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderRightWidth: 1, borderRightColor: colors.border, backgroundColor: colors.soft, minWidth: 96 },
  flag: { fontSize: 20 },
  ccText: { ...typography.subtitle },
  input: { flex: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.md, ...typography.body, letterSpacing: 0.5, minHeight: 48 },
  error: { ...typography.caption, color: colors.danger },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.cream, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '75%', padding: spacing.lg, gap: spacing.md },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  search: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, ...typography.body },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.sm, borderRadius: radius.md, minHeight: 48 },
}));
