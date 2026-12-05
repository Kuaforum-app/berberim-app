import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountList } from '../../components/AccountList';
import { Gradient } from '../../components/Gradient';
import { KindPicker } from '../../components/KindPicker';
import { PasswordField } from '../../components/PasswordField';
import { PhoneField } from '../../components/PhoneField';
import { Avatar, Button, Field, KEYBOARD_BEHAVIOR } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { PRIVACY_URL, TERMS_URL } from '../../core/config';
import { appleAvailable, appleButtonModule, googleAvailable } from '../../core/socialAuth';
import { fonts, radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { type Palette } from '../../core/theme';
import { useAuthForm } from '../../viewmodels/useAuthForm';

export function AuthScreen() {
  const { colors, typography, scheme } = useTheme();
  const s = useStyles();
  const vm = useAuthForm();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const social = vm.social;
  const register = vm.mode === 'register' || social !== null;
  const { accounts, recentProfiles, forgetRecentProfile } = useSession();
  const showGoogle = googleAvailable();
  const [showApple, setShowApple] = useState(false);
  useEffect(() => {
    appleAvailable().then(setShowApple);
  }, []);
  const apple = showApple ? appleButtonModule() : null;
  const socialOff = vm.busy || vm.socialBusy !== null;

  const showRecent = !social && !vm.picked && vm.mode === 'login' && recentProfiles.length > 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={KEYBOARD_BEHAVIOR}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xxl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Gradient style={[s.hero, { marginTop: -(insets.top + spacing.xxl), paddingTop: insets.top + spacing.xxxl }]}>
          <Image source={require('../../../assets/brand-mark-dark.png')} style={s.logo} accessibilityIgnoresInvertColors />
          <Text style={s.heroTitle} accessibilityLabel="HadiBakıma">
            <Text style={{ color: GOLD }}>Hadi</Text>Bakıma
          </Text>
          <Text style={s.heroLead}>
            {social
              ? `${vm.fields.fullName.trim() ? `Merhaba ${vm.fields.fullName.trim().split(' ')[0]}! ` : ''}${social.provider === 'APPLE' ? 'Apple' : 'Google'} hesabınla${social.email ? ` (${social.email})` : ''} devam ediyorsun. Son olarak işletmeni tanıyalım; şifre gerekmez.`
              : register ? 'İşletmeni kaydet, 1 ay ücretsiz dene. Müşterilerin QR ile randevu isteği göndersin.' : 'İşletme hesabınla giriş yap, randevularını yönet.'}
          </Text>
        </Gradient>

        {showRecent && (
          <View style={{ gap: spacing.sm }}>
            <Text style={typography.eyebrow}>SON GİRİŞ YAPANLAR</Text>
            {recentProfiles.map((p) => (
              <View key={p.staffId} style={s.recentRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => vm.pickProfile(p)}
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 }}
                >
                  <Avatar name={p.businessName} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={typography.subtitle}>{p.businessName}</Text>
                    <Text style={typography.caption}>
                      {p.fullName} · {p.provider === 'PASSWORD' ? 'E-posta ile' : p.provider === 'GOOGLE' ? 'Google ile' : 'Apple ile'}
                    </Text>
                  </View>
                </Pressable>
                <Pressable
                  accessibilityLabel="Listeden kaldır"
                  hitSlop={12}
                  onPress={() => forgetRecentProfile(p.staffId)}
                  style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Ionicons name="close" size={18} color={colors.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {!register && !vm.picked && accounts.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={typography.eyebrow}>BU TELEFONDAKİ HESAPLAR</Text>
            <AccountList />
            <Text style={[typography.caption, { textAlign: 'center' }]}>ya da başka bir hesapla giriş yap</Text>
          </View>
        ) : null}

        {social || vm.picked ? null : (
        <View style={s.tabs}>
          {(['login', 'register'] as const).map((m) => (
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: vm.mode === m }} key={m} style={[s.tab, vm.mode === m && s.tabOn]} onPress={() => vm.switchMode(m)}>
              <Text style={[s.tabText, vm.mode === m && { color: colors.ink }]}>{m === 'login' ? 'Giriş yap' : 'İşletme hesabıyla kaydol'}</Text>
            </Pressable>
          ))}
        </View>
        )}

        {register ? (
          <>
            <Field label="İşletme adı" value={vm.fields.businessName} onChangeText={vm.set('businessName')} error={vm.errors.businessName} placeholder="Örn. Işıltı Güzellik Salonu" autoCapitalize="words" />
            <KindPicker
              category={vm.category}
              audience={vm.audience}
              onCategory={vm.pickCategory}
              onAudience={vm.pickAudience}
              categoryError={vm.errors.category}
              audienceError={vm.errors.audience}
            />
            {social && vm.socialNameFromProvider ? null : (
            <Field label="Ad soyad" value={vm.fields.fullName} onChangeText={vm.set('fullName')} error={vm.errors.fullName} placeholder="Örn. Ahmet Yılmaz" autoCapitalize="words" />
            )}
            <PhoneField label="Cep telefonu" value={vm.fields.phone} onChangeText={vm.set('phone')} error={vm.errors.phone} />
          </>
        ) : null}
        {social ? null : (
        <>
        {vm.picked ? (
          <View style={[s.recentRow, { gap: spacing.md }]}>
            <Avatar name={vm.picked.businessName} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={typography.subtitle}>{vm.picked.businessName}</Text>
              <Text style={typography.caption}>{vm.picked.fullName} · {vm.picked.email}</Text>
            </View>
          </View>
        ) : (
        <Field label="E-posta" value={vm.fields.email} onChangeText={vm.set('email')} error={vm.errors.email} placeholder="ornek@mail.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        )}
        <PasswordField
          key={register ? 'new' : 'login'}
          label="Şifre"
          value={vm.fields.password}
          onChangeText={vm.set('password')}
          error={vm.errors.password}
          strength={register}
          onSubmitEditing={vm.submit}
        />
        </>
        )}

        {vm.formError ? (
          <View style={s.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.danger} />
            <Text style={{ color: colors.danger, flex: 1 }}>{vm.formError}</Text>
          </View>
        ) : null}

        <Button label={register ? 'Hesabı oluştur' : 'Giriş yap'} onPress={vm.submit} loading={vm.busy} disabled={vm.socialBusy !== null} />
        {social ? (
          <Pressable accessibilityRole="button" onPress={vm.cancelSocial} hitSlop={8} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md }}>
            <Text style={{ color: colors.muted, fontWeight: '700' }}>Vazgeç</Text>
          </Pressable>
        ) : null}
        {!register ? (
          <Pressable accessibilityRole="button" onPress={() => nav.navigate('ForgotPassword', { email: vm.fields.email })} hitSlop={8} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md }}>
            <Text style={{ color: colors.green, fontWeight: '700' }}>Şifremi unuttum</Text>
          </Pressable>
        ) : null}
        {vm.picked && (
          <Pressable accessibilityRole="button" onPress={vm.clearPicked} hitSlop={8} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md }}>
            <Text style={{ color: colors.green, fontWeight: '700' }}>Başka hesapla giriş yap</Text>
          </Pressable>
        )}
        {!social && (showGoogle || apple) && !vm.picked ? (
          <View style={{ gap: spacing.sm }}>
            <View style={s.orRow}>
              <View style={s.orLine} />
              <Text style={typography.caption}>ya da</Text>
              <View style={s.orLine} />
            </View>
            {apple ? (
              <View pointerEvents={socialOff ? 'none' : 'auto'} style={socialOff ? { opacity: 0.5 } : undefined}>
                <apple.AppleAuthenticationButton
                  buttonType={register ? apple.AppleAuthenticationButtonType.SIGN_UP : apple.AppleAuthenticationButtonType.SIGN_IN}
                  buttonStyle={scheme === 'dark' ? apple.AppleAuthenticationButtonStyle.WHITE : apple.AppleAuthenticationButtonStyle.BLACK}
                  cornerRadius={25}
                  style={{ height: 50 }}
                  onPress={() => vm.startSocial('APPLE')}
                />
              </View>
            ) : null}
            {showGoogle ? (
              <Button
                variant="ghost"
                icon="logo-google"
                label="Google ile devam et"
                onPress={() => vm.startSocial('GOOGLE')}
                loading={vm.socialBusy === 'GOOGLE'}
                disabled={socialOff}
              />
            ) : null}
          </View>
        ) : null}
        {/* Çalışan: işletmeden aldığı kodla kendi hesabını açar */}
        {social || vm.picked ? null : (
        <Pressable accessibilityRole="button" onPress={() => nav.navigate('Join')} style={({ pressed }) => [s.invite, pressed && { opacity: 0.85 }]}>
          <Ionicons name="ticket-outline" size={22} color={colors.green} />
          <View style={{ flex: 1 }}>
            <Text style={typography.subtitle}>Bir işletmede mi çalışıyorsun?</Text>
            <Text style={typography.caption}>Davet koduyla katıl</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
        )}
        {social ? null : (
          <Text style={[typography.caption, { textAlign: 'center' }]}>
            {register || showGoogle || apple ? 'Devam ederek ' : 'Giriş yaparak '}
            <Text style={s.link} onPress={() => Linking.openURL(TERMS_URL)}>
              Kullanım Koşulları
            </Text>
            'nı kabul etmiş olursun. Verilerin{' '}
            <Text style={s.link} onPress={() => Linking.openURL(PRIVACY_URL)}>
              Gizlilik ve Aydınlatma Metni
            </Text>
            'ne göre işlenir.
          </Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Koyu espresso başlık bandı iki modda da aynı; üstündeki yazılar sabit krem / gül altın
const GOLD = '#ECBC9F';

const useStyles = makeStyles((colors: Palette) => ({
  hero: {
    marginHorizontal: -spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
  },
  heroTitle: { fontFamily: fonts.display, fontSize: 34, color: '#FBF3EE', letterSpacing: -0.3 },
  heroLead: { color: 'rgba(251, 243, 238, 0.82)', fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 320 },
  invite: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, padding: spacing.lg, marginTop: spacing.sm },
  logo: { width: 88, height: 88, marginBottom: spacing.xs },
  tabs: { flexDirection: 'row', backgroundColor: colors.neutralSoft, borderRadius: radius.pill, padding: 4 },
  tab: { flex: 1, paddingVertical: 11, alignItems: 'center', borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.surface },
  tabText: { fontWeight: '700', color: colors.muted, fontSize: 13 },
  link: { color: colors.green, fontWeight: '700' },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  orLine: { flex: 1, height: 1, backgroundColor: colors.border },
  errorBox: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: colors.dangerSoft, padding: spacing.md, borderRadius: radius.md },
  recentRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: spacing.xs, paddingLeft: spacing.md, paddingRight: spacing.xs },
}));
