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
import { Avatar, Button, Field, KEYBOARD_BEHAVIOR, Note, SectionTitle } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { PRIVACY_URL, SHOW_PLANS, TERMS_URL } from '../../core/config';
import { appleAvailable, appleButtonModule, googleAvailable } from '../../core/socialAuth';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { fonts, type Palette, radius, spacing } from '../../core/theme';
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
      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xxxl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Gradient style={[s.hero, { marginTop: -(insets.top + spacing.xxl), paddingTop: insets.top + spacing.xxxl }]}>
          <View style={s.logoWrapper}>
            <Image source={require('../../../assets/brand-mark.png')} style={s.logo} accessibilityIgnoresInvertColors />
          </View>
          <Text style={s.heroTitle} accessibilityLabel="HadiBakıma">
            <Text style={{ color: colors.accent }}>Hadi</Text>Bakıma
          </Text>
          <Text style={s.heroLead}>
            {social
              ? `${vm.fields.fullName.trim() ? `Merhaba ${vm.fields.fullName.trim().split(' ')[0]}! ` : ''}${social.provider === 'APPLE' ? 'Apple' : 'Google'} hesabınla${social.email ? ` (${social.email})` : ''} devam ediyorsun. Son olarak işletmeni tanıyalım; şifre gerekmez.`
              : register ? (SHOW_PLANS ? 'İşletmeni kaydet, 1 ay ücretsiz dene. Müşterilerin QR ile randevu isteği göndersin.' : 'İşletmeni kaydet. Müşterilerin QR ile randevu isteği göndersin.') : 'İşletme hesabınla giriş yap, randevularını yönet.'}
          </Text>
        </Gradient>

        {showRecent && (
          <View style={{ gap: spacing.sm }}>
            <SectionTitle title="Hızlı Giriş" />
            {recentProfiles.map((p) => (
              <View key={p.staffId} style={s.recentCard}>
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
                <View style={s.recentPill}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${p.businessName} ile devam et`}
                    onPress={() => vm.pickProfile(p)}
                    hitSlop={8}
                  >
                    <Text style={s.recentPillText}>Devam</Text>
                  </Pressable>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Listeden kaldır"
                  hitSlop={12}
                  onPress={() => forgetRecentProfile(p.staffId)}
                  style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Ionicons name="close-outline" size={18} color={colors.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {!register && !vm.picked && accounts.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <SectionTitle title="Bu telefondaki hesaplar" />
            <AccountList />
            <Text style={[typography.caption, { textAlign: 'center' }]}>ya da başka bir hesapla giriş yap</Text>
          </View>
        ) : null}

        {social || vm.picked ? null : (
        <View style={s.tabs}>
          {(['login', 'register'] as const).map((m) => (
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: vm.mode === m }} key={m} style={[s.tab, vm.mode === m && s.tabOn]} onPress={() => vm.switchMode(m)}>
              <Text style={[s.tabText, vm.mode === m && { color: colors.ink }]}>{m === 'login' ? 'Giriş yap' : 'İşletme kaydı'}</Text>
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
          <View style={[s.recentCard, { gap: spacing.md }]}>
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
          <Note icon="alert-circle-outline" tone="danger" text={vm.formError} />
        ) : null}

        <Button label={register ? 'Hesabı oluştur' : 'Giriş yap'} onPress={vm.submit} loading={vm.busy} disabled={vm.socialBusy !== null} />
        {social ? (
          <Pressable accessibilityRole="button" onPress={vm.cancelSocial} hitSlop={8} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md }}>
            <Text style={{ color: colors.muted, fontWeight: '600' }}>Vazgeç</Text>
          </Pressable>
        ) : null}
        {!register ? (
          <Pressable accessibilityRole="button" onPress={() => nav.navigate('ForgotPassword', { email: vm.fields.email })} hitSlop={8} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md }}>
            <Text style={{ color: colors.brand2, fontWeight: '600' }}>Şifremi unuttum</Text>
          </Pressable>
        ) : null}
        {vm.picked && (
          <Pressable accessibilityRole="button" onPress={vm.clearPicked} hitSlop={8} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md }}>
            <Text style={{ color: colors.brand2, fontWeight: '600' }}>Başka hesapla giriş yap</Text>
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
          <Ionicons name="ticket-outline" size={22} color={colors.brand2} />
          <View style={{ flex: 1 }}>
            <Text style={typography.subtitle}>Bir işletmede mi çalışıyorsun?</Text>
            <Text style={typography.caption}>Davet koduyla katıl</Text>
          </View>
          <Ionicons name="chevron-forward-outline" size={18} color={colors.muted} />
        </Pressable>
        )}
        {social ? null : (
          <Text style={[typography.caption, { textAlign: 'center' }]}>
            {register || showGoogle || apple ? 'Devam ederek ' : 'Giriş yaparak '}
            <Text style={s.link} onPress={() => Linking.openURL(TERMS_URL)}>
              Kullanım Koşulları
            </Text>
            {'nı kabul etmiş olursun. Verilerin '}
            <Text style={s.link} onPress={() => Linking.openURL(PRIVACY_URL)}>
              Gizlilik ve Aydınlatma Metni
            </Text>
            {'ne göre işlenir.'}
          </Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors: Palette, { typography }) => ({
  hero: {
    marginHorizontal: -spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
  },
  logoWrapper: {
    width: 56,
    height: 56,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  logo: { width: 32, height: 32 },
  // Logo yazısı "HadiBakıma": başlıklar Bodoni Moda'ya geçti, logo Playfair'de kaldı.
  heroTitle: { ...typography.display, fontFamily: fonts.brand, fontSize: 34, color: colors.onBrand, letterSpacing: -0.3 },
  heroLead: { color: 'rgba(251, 243, 238, 0.82)', fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 320 },
  invite: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, padding: spacing.lg, marginTop: spacing.sm },
  tabs: { flexDirection: 'row', backgroundColor: colors.neutralSoft, borderRadius: radius.pill, padding: 4 },
  tab: { flex: 1, paddingVertical: 11, alignItems: 'center', borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.surface },
  tabText: { fontWeight: '600', color: colors.muted, fontSize: 13 },
  link: { color: colors.brand2, fontWeight: '600' },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  orLine: { flex: 1, height: 1, backgroundColor: colors.border },
  recentCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    backgroundColor: colors.surface, 
    borderRadius: radius.xl, 
    borderWidth: 1, 
    borderColor: colors.border, 
    paddingVertical: spacing.sm, 
    paddingHorizontal: spacing.md 
  },
  recentPill: {
    backgroundColor: colors.brand2 + '15',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  recentPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand2,
  },
}));
