import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { AccountSheet } from '../../components/AccountList';
import { ThemePicker } from '../../components/ThemePicker';
import { Avatar } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { PRIVACY_URL, TERMS_URL } from '../../core/config';
import { confirm } from '../../core/dialog';
import { spacing } from '../../core/theme';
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
    { icon: 'person-circle-outline', title: 'Profilim', sub: 'Bilgilerim, çalışma düzenim, işlerim', to: 'MyProfile' },
    { icon: 'storefront-outline', title: 'İşletme profili', sub: 'Profilin: bilgiler, fotoğraflar, hizmetler, ekip', to: 'Preview', params: { mode: 'view' }, owner: true },
    { icon: 'cut-outline', title: 'Hizmetler ve fiyatlar', sub: 'Müşterilerin seçtiği liste', to: 'Services', owner: true },
    { icon: 'people-outline', title: 'Çalışanlar', sub: 'Ekle, pasife al, şifre sıfırla', to: 'Staff', owner: true },
    { icon: 'notifications-outline', title: 'Bildirimler', sub: 'İstekler, iptaller, hatırlatmalar', to: 'Notifications' },
    { icon: 'stats-chart-outline', title: 'İstatistikler', sub: 'Geçmiş randevular, ciro, gelmeyenler', to: 'Stats' },
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: bottomInset + spacing.xxxl, gap: spacing.xs }}>
      <View style={{ gap: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Avatar name={session?.fullName ?? ''} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={[typography.body, { fontWeight: '700' }]}>{session?.fullName}</Text>
            <Text style={typography.caption}>
              {session?.businessName} · {isOwner ? 'İşletme sahibi' : 'Çalışan'}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <Pressable accessibilityRole="button" style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }} onPress={() => setAccountsOpen(true)}>
            <Ionicons name="swap-horizontal" size={16} color={colors.green} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.green }}>Hesap değiştir{accounts.length > 1 ? ` (${accounts.length})` : ''}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }} onPress={logout}>
            <Ionicons name="log-out-outline" size={16} color={colors.danger} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.danger }}>Çıkış yap</Text>
          </Pressable>
        </View>
      </View>
      <AccountSheet visible={accountsOpen} onClose={() => setAccountsOpen(false)} />
      <Text style={s.section}>AYARLAR</Text>
      {items
        .filter((i) => !i.owner || isOwner)
        .map((i, index, arr) => (
          <Pressable
            key={i.to}
            accessibilityRole="button"
            accessibilityLabel={i.title}
            onPress={() => go(i.to, i.params)}
            style={({ pressed }) => [s.row, index !== arr.length - 1 && s.rowDivider, pressed && { backgroundColor: colors.neutralSoft }]}
          >
            <View style={{ width: 24, alignItems: 'center' }}>
              <Ionicons name={i.icon} size={20} color={colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[typography.body, { fontWeight: '600' }]}>{i.title}</Text>
              <Text style={typography.caption} numberOfLines={1}>{i.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.placeholder} />
          </Pressable>
        ))}
      <Text style={s.section}>GÖRÜNÜM</Text>
      <ThemePicker />
      <View style={s.legal}>
        <Text style={s.legalLink} accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)}>
          Gizlilik ve KVKK
        </Text>
        <Text style={typography.caption}>·</Text>
        <Text style={s.legalLink} accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)}>
          Kullanım koşulları
        </Text>
        <Text style={typography.caption}>·</Text>
        <Text style={[s.legalLink, { color: colors.danger }]} onPress={() => go('DeleteAccount')} accessibilityRole="link">
          Hesabı sil
        </Text>
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2, minHeight: 52 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  section: { fontSize: 11, fontWeight: '700', letterSpacing: 1, color: colors.muted, marginTop: spacing.md },
  legal: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.sm },
  legalLink: { color: colors.muted, fontSize: 13, textDecorationLine: 'underline', paddingVertical: 12 },
}));
