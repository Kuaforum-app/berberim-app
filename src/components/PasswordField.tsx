import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { checkPassword } from '../core/password';
import { radius, spacing } from '../core/theme';

/**
 * Yeni şifre alanı: göster/gizle, güç göstergesi ve kurallar (yazdıkça ✓). Kurallar sunucuyla aynı.
 * strength=false: sadece göster/gizle (giriş ekranı, mevcut şifre).
 */
export function PasswordField({
  label,
  value,
  onChangeText,
  error,
  strength = true,
  onSubmitEditing,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string;
  strength?: boolean;
  onSubmitEditing?: () => void;
}) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const [show, setShow] = useState(false);
  const c = checkPassword(value);
  const barColor = [colors.border, colors.danger, colors.warning, colors.done, colors.done][c.score];
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.row, error ? { borderColor: colors.danger } : null]}>
        <TextInput
          style={s.input}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType={strength ? 'newPassword' : 'password'}
          placeholderTextColor={colors.placeholder}
          onSubmitEditing={onSubmitEditing}
        />
        <Pressable onPress={() => setShow((v) => !v)} hitSlop={8} style={s.eye} accessibilityLabel={show ? 'Şifreyi gizle' : 'Şifreyi göster'}>
          <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
        </Pressable>
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
      {strength ? (
        <View style={{ gap: spacing.xs }}>
          <View style={s.bars}>
            {[1, 2, 3, 4].map((i) => (
              <View key={i} style={[s.bar, { backgroundColor: i <= c.score ? barColor : colors.border }]} />
            ))}
            <Text style={[s.strength, { color: c.score ? barColor : colors.muted }]}>{c.label || 'Şifre gücü'}</Text>
          </View>
          {c.rules.map((r) => (
            <View key={r.text} style={s.rule}>
              <Ionicons name={r.ok ? 'checkmark-circle-outline' : 'ellipse-outline'} size={16} color={r.ok ? colors.done : colors.muted} />
              <Text style={[typography.caption, r.ok && { color: colors.ink }]}>{r.text}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  label: { ...typography.eyebrow },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, minHeight: 48 },
  input: { flex: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, ...typography.body },
  eye: { paddingHorizontal: spacing.md },
  error: { ...typography.caption, color: colors.danger },
  bars: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  bar: { flex: 1, height: 6, borderRadius: radius.sm },
  strength: { ...typography.eyebrow, marginLeft: spacing.sm, minWidth: 64, textAlign: 'right' },
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
}));
