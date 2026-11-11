import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { AccountSheet } from '../../components/AccountList';
import { ThemePicker } from '../../components/ThemePicker';
import { Avatar, Card } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { PRIVACY_URL, TERMS_URL } from '../../core/config';
import { confirm } from '../../core/dialog';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';

type Icon = React.ComponentProps<typeof Ionicons>['name'];

/**
 * Menü içeriği: sağ üstteki ☰ ile açılan çekmecede gösterilir (components/MenuDrawer).
 * onNavigate: bir öğeye dokununca önce çekmece kapanır, sonra ekran açılır.
 */
export function MenuContent({ onNavigate, bottomInset = 0 }: { onNavigate: () => void; bottomInset?: number }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const go = (to: string, params?: object) => {
    onNavigate();
    nav.navigate(to, params);
  };
  const { session, isOwner, signOut, accounts } = useSession();
  const [accountsOpen, setAccountsOpen] = useState(false);
  const logout = async () => {
    if (await confirm('Çıkış yapılsın mı?', 'Bu hesap telefondan kaldırılır; tekrar girmek için şifre gerekir.', 'Çıkış yap')) {
      onNavigate();
      await signOut();
    }
  };

  const items: { icon: Icon; title: string; sub: string; to: string; params?: object; owner?: boolean }[] = [
    { icon: 'qr-code-outline', title: 'QR kod ve link', sub: 'Müşterilerine paylaş', to: 'Qr' },
    { icon: 'storefront-outline', title: 'İşletme profili', sub: 'Profilin: bilgiler, fotoğraflar, hizmetler, ekip', to: 'Preview', params: { mode: 'view' }, owner: true },
    { icon: 'cut-outline', title: 'Hizmetler ve fiyatlar', sub: 'Müşterilerin seçtiği liste', to: 'Services', owner: true },
    { icon: 'people-outline', title: 'Çalışanlar', sub: 'Ekle, pasife al, şifre sıfırla', to: 'Staff', owner: true },
    { icon: 'person-circle-outline', title: 'Profilim', sub: 'Bilgilerim, çalışma düzenim, işlerim', to: 'MyProfile' },
    { icon: 'lock-closed-outline', title: 'Saat blokla', sub: 'İzin, yemek molası', to: 'BlockTime' },
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: bottomInset + spacing.xxxl, gap: spacing.md }}>
      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Avatar name={session?.fullName ?? ''} size={52} />
          <View style={{ flex: 1 }}>
            <Text style={typography.subtitle}>{session?.fullName}</Text>
            <Text style={typography.caption}>
              {session?.businessName} · {isOwner ? 'İşletme sahibi' : 'Çalışan'}
            </Text>
          </View>
        </View>
        <View style={s.accountActions}>
          <Pressable accessibilityRole="button" style={s.accountBtn} onPress={() => setAccountsOpen(true)}>
            <Ionicons name="swap-horizontal" size={18} color={colors.green} />
            <Text style={s.accountBtnText}>Hesap değiştir{accounts.length > 1 ? ` (${accounts.length})` : ''}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={[s.accountBtn, { backgroundColor: colors.dangerSoft }]} onPress={logout}>
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            <Text style={[s.accountBtnText, { color: colors.danger }]}>Çıkış yap</Text>
          </Pressable>
        </View>
      </Card>
      <AccountSheet visible={accountsOpen} onClose={() => setAccountsOpen(false)} />
      {items
        .filter((i) => !i.owner || isOwner)
        .map((i) => (
          <Pressable accessibilityRole="button" key={i.to} onPress={() => go(i.to, i.params)}>
            <Card style={s.row}>
              <View style={s.icon}>
                <Ionicons name={i.icon} size={22} color={colors.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={typography.subtitle}>{i.title}</Text>
                <Text style={typography.caption}>{i.sub}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Card>
          </Pressable>
        ))}
      <ThemePicker />
      <View style={s.legal}>
        <Text style={s.legalLink} onPress={() => Linking.openURL(PRIVACY_URL)}>
          Gizlilik ve KVKK
        </Text>
        <Text style={typography.caption}>·</Text>
        <Text style={s.legalLink} onPress={() => Linking.openURL(TERMS_URL)}>
          Kullanım koşulları
        </Text>
        <Text style={typography.caption}>·</Text>
        <Text style={[s.legalLink, { color: colors.danger }]} onPress={() => go('DeleteAccount')} accessibilityRole="link">
          Hesabı sil
        </Text>
      </View>
      {/* Çıkış her zaman listenin en sonunda */}
      <Pressable accessibilityRole="button" onPress={logout}>
        <Card style={{ ...s.row, marginTop: spacing.sm }}>
          <View style={[s.icon, { backgroundColor: colors.dangerSoft }]}>
            <Ionicons name="log-out-outline" size={22} color={colors.danger} />
          </View>
          <Text style={[typography.subtitle, { color: colors.danger, flex: 1 }]}>Çıkış yap</Text>
        </Card>
      </Pressable>
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  legal: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.sm },
  legalLink: { color: colors.muted, fontSize: 13, textDecorationLine: 'underline' },
  accountActions: { flexDirection: 'row', gap: spacing.sm },
  accountBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.soft, borderRadius: radius.md, paddingVertical: 11 },
  accountBtnText: { color: colors.green, fontWeight: '700', fontSize: 14 },
  icon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
}));
