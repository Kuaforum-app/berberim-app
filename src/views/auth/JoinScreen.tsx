import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FadeIn } from '../../components/FadeIn';
import { PasswordField } from '../../components/PasswordField';
import { PhoneField } from '../../components/PhoneField';
import { Button, Field, KEYBOARD_BEHAVIOR } from '../../components/ui';
import { mediaUrl } from '../../core/api/client';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { type Palette, radius, spacing } from '../../core/theme';
import { useJoin } from '../../viewmodels/useJoin';

/** Personel: işletmeden aldığı davet koduyla hesabını açar ve ekibe katılır. */
export function JoinScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const vm = useJoin(route.params?.code);
  const logo = mediaUrl(vm.invite?.businessAvatarUrl);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={KEYBOARD_BEHAVIOR}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.xl, paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxxl, gap: spacing.lg }}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable accessibilityRole="button" onPress={() => (vm.invite ? vm.reset() : nav.goBack())} style={s.back} hitSlop={10} accessibilityLabel="Geri">
          <Ionicons name="arrow-back-outline" size={22} color={colors.brand2} />
          <Text style={{ color: colors.brand2, fontWeight: '600' }}>{vm.invite ? 'Kodu değiştir' : 'Girişe dön'}</Text>
        </Pressable>

        {!vm.invite ? (
          <FadeIn key="code" style={{ gap: spacing.lg }}>
            <View style={{ gap: spacing.sm, alignItems: 'center' }}>
              <View style={s.icon}>
                <Ionicons name="ticket-outline" size={26} color={colors.onBrand} />
              </View>
              <Text style={typography.title}>Davet koduyla katıl</Text>
              <Text style={[typography.body, { color: colors.muted, textAlign: 'center' }]}>
                Çalıştığın işletmenin sahibinden aldığın 6 karakterlik kodu yaz. Hesabın doğrudan o işletmeye bağlanır.
              </Text>
            </View>
            <Field
              label="Davet kodu"
              value={vm.code}
              onChangeText={vm.setCode}
              placeholder="K7M-42P"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={7}
              error={vm.errors.code}
              onSubmitEditing={() => vm.check()}
              style={s.codeInput}
            />
            <Button label="Devam" icon="arrow-forward-outline" onPress={() => vm.check()} loading={vm.checking} disabled={vm.code.length < 7} />
            <Text style={[typography.caption, { textAlign: 'center' }]}>Kodun yok mu? İşletme sahibinden Menü → Çalışanlar → "Davet et" ile kod göndermesini iste.</Text>
          </FadeIn>
        ) : (
          <FadeIn key="form" style={{ gap: spacing.lg }}>
            <View style={s.business}>
              {logo ? (
                <Image source={{ uri: logo }} style={s.logo} />
              ) : (
                <View style={[s.logo, s.logoEmpty]}>
                  <Ionicons name="storefront-outline" size={24} color={colors.brand2} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={typography.caption}>Katıldığın işletme</Text>
                <Text style={typography.heading}>{vm.invite.businessName}</Text>
              </View>
              <Ionicons name="checkmark-circle-outline" size={24} color={colors.brand2} />
            </View>
            <Text style={[typography.body, { color: colors.muted }]}>Bilgilerini yaz; giriş için bu e-posta ve şifreyi kullanacaksın.</Text>
            <Field label="Ad soyad" value={vm.fullName} onChangeText={vm.setFullName} error={vm.errors.fullName} placeholder="Örn. Can Demir" autoCapitalize="words" />
            <Field label="E-posta" value={vm.email} onChangeText={vm.setEmail} error={vm.errors.email} placeholder="ornek@mail.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            <PhoneField label="Cep telefonu (isteğe bağlı)" value={vm.phone} onChangeText={vm.setPhone} error={vm.errors.phone} />
            <PasswordField label="Şifre" value={vm.password} onChangeText={vm.setPassword} error={vm.errors.password} onSubmitEditing={vm.submit} />
            {vm.formError ? <Text style={{ color: colors.danger }}>{vm.formError}</Text> : null}
            <Button label="Hesabımı aç ve katıl" icon="person-add-outline" onPress={vm.submit} loading={vm.busy} />
          </FadeIn>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors: Palette, { typography }) => ({
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  icon: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.brand2, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  codeInput: { ...typography.valueLg, fontSize: 28, letterSpacing: 6, textAlign: 'center', color: colors.ink },
  business: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.brand2, padding: spacing.md },
  logo: { width: 52, height: 52, borderRadius: radius.md },
  logoEmpty: { backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
}));
