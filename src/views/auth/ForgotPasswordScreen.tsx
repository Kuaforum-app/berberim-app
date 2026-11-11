import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PasswordField } from '../../components/PasswordField';
import { Button, Field } from '../../components/ui';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { type Palette } from '../../core/theme';
import { useForgotPassword } from '../../viewmodels/useForgotPassword';

function Note({ icon, text, danger, success }: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string; danger?: boolean; success?: boolean }) {
  const { colors } = useTheme();
  const s = useNoteStyles();
  const fg = danger ? colors.danger : success ? colors.greenDark : colors.ink;
  const bg = danger ? colors.dangerSoft : success ? colors.soft : colors.surface;
  return (
    <View style={[s.note, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={18} color={fg} />
      <Text style={{ color: fg, flex: 1 }}>{text}</Text>
    </View>
  );
}

const useNoteStyles = makeStyles((colors: Palette) => ({
  note: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
}));

export function ForgotPasswordScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const vm = useForgotPassword(route.params?.email ?? '');
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Button label="Girişe dön" icon="chevron-back" variant="ghost" small style={{ alignSelf: 'flex-start' }} onPress={() => nav.goBack()} />
        <Text style={typography.title}>Şifreni sıfırla</Text>

        {vm.step === 'email' ? (
          <>
            <Text style={[typography.body, { color: colors.muted }]}>Hesabının e-posta adresini yaz, sana 6 haneli bir kod gönderelim.</Text>
            <Field label="E-posta" value={vm.email} onChangeText={vm.setEmail} placeholder="ornek@mail.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} onSubmitEditing={vm.sendCode} />
            <Button label="Kod gönder" onPress={vm.sendCode} loading={vm.busy} />
          </>
        ) : vm.step === 'code' ? (
          <>
            {vm.info ? <Note icon="mail-outline" text={vm.info} /> : null}
            <Field label="Kod" value={vm.code} onChangeText={vm.setCode} placeholder="••••••" keyboardType="number-pad" maxLength={6} style={s.code} />
            <PasswordField label="Yeni şifre" value={vm.password} onChangeText={vm.setPassword} onSubmitEditing={vm.reset} />
            <Text style={typography.caption}>Şifre değişince diğer cihazlardaki oturumlar kapanır.</Text>
            <Button label="Şifreyi değiştir" onPress={vm.reset} loading={vm.busy} />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button label="Tekrar gönder" variant="secondary" small style={{ flex: 1 }} onPress={vm.resend} disabled={vm.busy} />
              <Button label="E-postayı değiştir" variant="ghost" small style={{ flex: 1 }} onPress={vm.back} disabled={vm.busy} />
            </View>
          </>
        ) : (
          <>
            <Note icon="checkmark-circle" text="Şifren değişti. Yeni şifrenle giriş yapabilirsin." success />
            <Button label="Girişe dön" onPress={() => nav.goBack()} />
          </>
        )}

        {vm.error ? <Note icon="alert-circle" text={vm.error} danger /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors: Palette, { typography }) => ({
  code: { fontSize: 24, letterSpacing: 8, fontWeight: '700', textAlign: 'center' },
}));
