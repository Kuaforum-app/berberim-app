import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountList } from '../../components/AccountList';
import { PasswordField } from '../../components/PasswordField';
import { PhoneField } from '../../components/PhoneField';
import { Button, Field } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { PRIVACY_URL, TERMS_URL } from '../../core/config';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { type Palette } from '../../core/theme';
import { useAuthForm } from '../../viewmodels/useAuthForm';

export function AuthScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const vm = useAuthForm();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const register = vm.mode === 'register';
  const { accounts } = useSession();

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xxl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
        <View style={s.brand}>
          <View style={s.logo}>
            <Ionicons name="cut" size={26} color={colors.onBrand} />
          </View>
          <Text style={typography.display}>HadiBakıma</Text>
          <Text style={[typography.body, { color: colors.muted }]}>
            {register ? 'İşletmeni kaydet, 14 gün ücretsiz dene. Müşterilerin QR ile randevu isteği göndersin.' : 'İşletme hesabınla giriş yap, randevularını yönet.'}
          </Text>
        </View>

        {!register && accounts.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={typography.eyebrow}>BU TELEFONDAKİ HESAPLAR</Text>
            <AccountList />
            <Text style={[typography.caption, { textAlign: 'center' }]}>ya da başka bir hesapla giriş yap</Text>
          </View>
        ) : null}

        <View style={s.tabs}>
          {(['login', 'register'] as const).map((m) => (
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: vm.mode === m }} key={m} style={[s.tab, vm.mode === m && s.tabOn]} onPress={() => vm.switchMode(m)}>
              <Text style={[s.tabText, vm.mode === m && { color: colors.ink }]}>{m === 'login' ? 'Giriş yap' : 'İşletme hesabıyla kaydol'}</Text>
            </Pressable>
          ))}
        </View>

        {register ? (
          <>
            <Field label="İşletme adı" value={vm.fields.businessName} onChangeText={vm.set('businessName')} error={vm.errors.businessName} placeholder="Örn. Usta Makas Berber" autoCapitalize="words" />
            <Field label="Ad soyad" value={vm.fields.fullName} onChangeText={vm.set('fullName')} error={vm.errors.fullName} placeholder="Örn. Ahmet Yılmaz" autoCapitalize="words" />
            <PhoneField label="Cep telefonu" value={vm.fields.phone} onChangeText={vm.set('phone')} error={vm.errors.phone} />
          </>
        ) : null}
        <Field label="E-posta" value={vm.fields.email} onChangeText={vm.set('email')} error={vm.errors.email} placeholder="ornek@mail.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <PasswordField
          key={register ? 'new' : 'login'}
          label="Şifre"
          value={vm.fields.password}
          onChangeText={vm.set('password')}
          error={vm.errors.password}
          strength={register}
          onSubmitEditing={vm.submit}
        />

        {vm.formError ? (
          <View style={s.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.danger} />
            <Text style={{ color: colors.danger, flex: 1 }}>{vm.formError}</Text>
          </View>
        ) : null}

        <Button label={register ? 'Hesabı oluştur' : 'Giriş yap'} onPress={vm.submit} loading={vm.busy} />
        {!register ? (
          <Pressable accessibilityRole="button" onPress={() => nav.navigate('ForgotPassword', { email: vm.fields.email })} hitSlop={8} style={{ alignSelf: 'center' }}>
            <Text style={{ color: colors.green, fontWeight: '700' }}>Şifremi unuttum</Text>
          </Pressable>
        ) : null}
        {/* Çalışan: işletmeden aldığı kodla kendi hesabını açar */}
        <Pressable accessibilityRole="button" onPress={() => nav.navigate('Join')} style={({ pressed }) => [s.invite, pressed && { opacity: 0.85 }]}>
          <Ionicons name="ticket-outline" size={22} color={colors.green} />
          <View style={{ flex: 1 }}>
            <Text style={typography.subtitle}>Bir işletmede mi çalışıyorsun?</Text>
            <Text style={typography.caption}>Davet koduyla katıl</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
        {register ? (
          <Text style={[typography.caption, { textAlign: 'center' }]}>
            Kaydolarak{' '}
            <Text style={s.link} onPress={() => Linking.openURL(TERMS_URL)}>
              Kullanım Koşulları
            </Text>
            'nı kabul etmiş olursun. Verilerin{' '}
            <Text style={s.link} onPress={() => Linking.openURL(PRIVACY_URL)}>
              Gizlilik ve Aydınlatma Metni
            </Text>
            'ne göre işlenir.
          </Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors: Palette) => ({
  invite: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, padding: spacing.lg, marginTop: spacing.sm },
  brand: { gap: spacing.sm, marginBottom: spacing.sm },
  logo: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  tabs: { flexDirection: 'row', backgroundColor: colors.neutralSoft, borderRadius: radius.md, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: radius.sm },
  tabOn: { backgroundColor: colors.surface },
  tabText: { fontWeight: '700', color: colors.muted, fontSize: 13 },
  link: { color: colors.green, fontWeight: '700' },
  errorBox: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: colors.dangerSoft, padding: spacing.md, borderRadius: radius.md },
}));
