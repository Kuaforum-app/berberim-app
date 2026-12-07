import React, { useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { radius, spacing } from '../core/theme';

/**
 * Tek haneli kutular halinde kod girişi. Arkada tek bir görünmez TextInput var: yapıştırma ve SMS/e-posta
 * otomatik doldurma (oneTimeCode) çalışır, silme doğal davranır. Kutulara dokununca klavye açılır.
 */
export function CodeBoxes({ value, onChange, length = 6, onFilled, autoFocus }: {
  value: string;
  onChange: (v: string) => void;
  length?: number;
  onFilled?: (v: string) => void;
  autoFocus?: boolean;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, length - 1);

  return (
    <Pressable onPress={() => input.current?.focus()} accessibilityLabel="Doğrulama kodu" style={s.row}>
      {Array.from({ length }, (_, i) => {
        const on = focused && i === active;
        return (
          <View key={i} style={[s.box, { borderColor: on ? colors.brand2 : colors.border, borderWidth: on ? 2 : 1 }]}>
            <Text style={s.digit}>{value[i] ?? ''}</Text>
          </View>
        );
      })}
      <TextInput
        ref={input}
        value={value}
        onChangeText={(t) => {
          const v = t.replace(/\D/g, '').slice(0, length);
          onChange(v);
          if (v.length === length) onFilled?.(v);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={length}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        caretHidden
        style={s.hidden}
      />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'center' },
  box: { flex: 1, maxWidth: 52, aspectRatio: 0.85, borderRadius: radius.md, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 24, fontWeight: '700', color: colors.ink },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
}));
