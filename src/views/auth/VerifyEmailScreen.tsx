import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Field, KEYBOARD_BEHAVIOR, Note } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { radius, spacing } from '../../core/theme';
import { useEmailVerification } from '../../viewmodels/useEmailVerification';

/**
 * Kayıttan hemen sonra: e-posta doğrulanmadan uygulamaya geçilmez. Kod doğrulanınca oturumdaki
 * emailVerified true olur ve RootNavigator normal akışı (karşılama → Bugün) açar.
 */
export function VerifyEmailScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { signOut } = useSession();
  const vm = useEmailVerification();

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={KEYBOARD_BEHAVIOR}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.xl, paddingTop: insets.top + spacing.xxxl, paddingBottom: insets.bottom + spacing.xxxl, gap: spacing.lg }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.icon}>
          <Ionicons name="mail-unread-outline" size={30} color={colors.brand2} />
        </View>
        <Text style={typography.title}>E-postanı doğrula</Text>
        <Text style={[typography.body, { color: colors.muted }]}>
          Kayıtta yazdığın e-postaya 6 haneli bir kod gönderdik. Kodu gir, işletmeni hazırlamaya devam edelim.
        </Text>
        <Field
          label="Doğrulama kodu"
          value={vm.code}
          onChangeText={vm.setCode}
          placeholder="••••••"
          keyboardType="number-pad"
          maxLength={6}
          style={s.code}
          onSubmitEditing={vm.verify}
          autoFocus
        />
        {vm.error ? <Note icon="alert-circle-outline" tone="danger" text={vm.error} /> : null}
        {vm.info ? <Note icon="mail-outline" tone="accent" text={vm.info} /> : null}
        <Button label="Doğrula ve devam et" icon="checkmark" onPress={vm.verify} loading={vm.busy} />
        <Button label="Kodu tekrar gönder" variant="secondary" onPress={vm.resend} disabled={vm.busy} />
        <Text style={[typography.caption, { color: colors.muted, textAlign: 'center' }]}>Kod gelmediyse istenmeyen (spam) klasörüne de bak.</Text>
        <Button label="Çıkış yap" variant="ghost" small style={{ alignSelf: 'center' }} onPress={signOut} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  icon: { width: 60, height: 60, borderRadius: radius.lg, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  code: { fontSize: 24, letterSpacing: 10, fontWeight: '600', textAlign: 'center' },
}));
