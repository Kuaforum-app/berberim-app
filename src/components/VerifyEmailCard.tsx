import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { radius, spacing } from '../core/theme';
import { useEmailVerification } from '../viewmodels/useEmailVerification';
import { Button, Card, Field } from './ui';

/** E-posta doğrulanmadıysa: "Sayfan henüz müşterilere kapalı" + kod girişi. */
export function VerifyEmailCard() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const vm = useEmailVerification();
  if (!vm.needed) return null;
  return (
    <Card style={{ borderColor: colors.warning, gap: spacing.md }}>
      <View style={s.head}>
        <View style={s.icon}>
          <Ionicons name="mail-unread-outline" size={22} color={colors.warning} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={typography.subtitle}>E-postanı doğrula</Text>
          <Text style={typography.caption}>Sayfan doğrulamadan sonra müşterilere açılır. E-postana gelen 6 haneli kodu gir.</Text>
        </View>
      </View>
      <Field label="Doğrulama kodu" value={vm.code} onChangeText={vm.setCode} placeholder="••••••" keyboardType="number-pad" maxLength={6} style={s.code} onSubmitEditing={vm.verify} />
      {vm.error ? <Text style={{ color: colors.danger }}>{vm.error}</Text> : null}
      {vm.info ? <Text style={{ color: colors.greenDark }}>{vm.info}</Text> : null}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button label="Tekrar gönder" variant="ghost" small style={{ flex: 1 }} onPress={vm.resend} disabled={vm.busy} />
        <Button label="Doğrula" small style={{ flex: 1.3 }} onPress={vm.verify} loading={vm.busy} icon="checkmark" />
      </View>
    </Card>
  );
}

const useStyles = makeStyles((colors) => ({
  head: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  icon: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.warningSoft, alignItems: 'center', justifyContent: 'center' },
  code: { fontSize: 22, letterSpacing: 8, fontWeight: '600', textAlign: 'center' },
}));
