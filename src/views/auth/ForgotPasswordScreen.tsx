import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PasswordField } from '../../components/PasswordField';
import { Button, Field, KEYBOARD_BEHAVIOR, Note } from '../../components/ui';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { type Palette, spacing } from '../../core/theme';
import { useForgotPassword } from '../../viewmodels/useForgotPassword';

export function ForgotPasswordScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const vm = useForgotPassword(route.params?.email ?? '');
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={KEYBOARD_BEHAVIOR}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxxl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Button label="Girişe dön" icon="chevron-back-outline" variant="ghost" small style={{ alignSelf: 'flex-start' }} onPress={() => nav.goBack()} />
        <Text style={typography.title}>Şifreni sıfırla</Text>

        {vm.step === 'email' ? (
          <>
            <Text style={[typography.body, { color: colors.muted }]}>Hesabının e-posta adresini yaz, sana 6 haneli bir kod gönderelim.</Text>
            <Field label="E-posta" value={vm.email} onChangeText={vm.setEmail} placeholder="ornek@mail.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} onSubmitEditing={vm.sendCode} />
            <Button label="Kod gönder" onPress={vm.sendCode} loading={vm.busy} />
          </>
        ) : vm.step === 'code' ? (
          <>
            {vm.info ? <Note icon="mail-outline" tone="accent" text={vm.info} /> : null}
            <Field label="Kod" value={vm.code} onChangeText={vm.setCode} placeholder="••••••" keyboardType="number-pad" maxLength={6} style={s.code} onSubmitEditing={vm.verifyCode} />
            <Button label="Devam" onPress={vm.verifyCode} loading={vm.busy} />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button
                label={vm.resendLeft > 0 ? `Tekrar gönder (${Math.floor(vm.resendLeft / 60)}:${String(vm.resendLeft % 60).padStart(2, '0')})` : 'Tekrar gönder'}
                variant="secondary"
                small
                style={{ flex: 1 }}
                onPress={vm.resend}
                disabled={vm.busy || vm.resendLeft > 0}
              />
              <Button label="E-postayı değiştir" variant="ghost" small style={{ flex: 1 }} onPress={vm.back} disabled={vm.busy} />
            </View>
          </>
        ) : vm.step === 'password' ? (
          <>
            <Text style={[typography.body, { color: colors.muted }]}>Kod doğrulandı. Yeni şifreni belirle.</Text>
            <PasswordField label="Yeni şifre" value={vm.password} onChangeText={vm.setPassword} onSubmitEditing={vm.reset} />
            <PasswordField
              label="Yeni şifre (tekrar)"
              value={vm.passwordAgain}
              onChangeText={vm.setPasswordAgain}
              onSubmitEditing={vm.reset}
              strength={false}
              error={vm.passwordAgain.length > 0 && vm.passwordAgain !== vm.password ? 'Şifreler aynı değil.' : undefined}
            />
            {vm.passwordAgain.length > 0 && vm.passwordAgain === vm.password ? (
              <Text style={[typography.caption, { color: colors.brand2 }]}>Şifreler eşleşiyor ✓</Text>
            ) : null}
            <Text style={typography.caption}>Şifre değişince diğer cihazlardaki oturumlar kapanır.</Text>
            <Button label="Şifreyi değiştir" onPress={vm.reset} loading={vm.busy} />
            <Button label="Koda dön" variant="ghost" small style={{ alignSelf: 'flex-start' }} onPress={vm.backToCode} disabled={vm.busy} />
          </>
        ) : (
          <>
            <Note icon="checkmark-circle-outline" tone="accent" text="Şifren değişti. Yeni şifrenle giriş yapabilirsin." />
            <Button label="Girişe dön" onPress={() => nav.goBack()} />
          </>
        )}

        {vm.error ? <Note icon="alert-circle-outline" tone="danger" text={vm.error} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors: Palette, { typography }) => ({
  code: { ...typography.valueLg, fontSize: 24, letterSpacing: 8, textAlign: 'center', color: colors.ink },
}));
