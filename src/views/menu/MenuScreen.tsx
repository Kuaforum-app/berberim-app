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
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';

type Icon = React.ComponentProps<typeof Ionicons>['name'];

type NavItem = { icon: Icon; title: string; sub: string; to: string; params?: object; owner?: boolean };

/** Kart içindeki tek satır: ikon (36dp yuvarlak zemin), başlık + alt yazı, sağda chevron, altta ikonun sağından başlayan ayırıcı. */
function MenuRow({
  icon,
  title,
  sub,
  onPress,
  last,
  textTone,
}: {
  icon: Icon;
  title: string;
  sub?: string;
  onPress: () => void;
  last?: boolean;
  textTone?: string;
}) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onPress}
        style={({ pressed }) => [s.row, pressed && { backgroundColor: colors.neutralSoft }]}
      >
        <View style={s.iconWrap}>
          <Ionicons name={icon} size={18} color={colors.brand2} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.subtitle, textTone ? { color: textTone } : null]}>{title}</Text>
          {sub ? (
            <Text style={typography.caption} numberOfLines={1}>
              {sub}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward-outline" size={16} color={colors.placeholder} />
      </Pressable>
      {last ? null : <View style={s.divider} />}
    </View>
  );
}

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

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: 'İŞLETME',
      items: [
        // İşletme profili menüde yok: sahipte alttaki Profil sekmesi zaten o ekran.
        { icon: 'cut-outline', title: 'Hizmetler ve fiyatlar', sub: 'Müşterilerin seçtiği liste', to: 'Services', owner: true },
        { icon: 'people-outline', title: 'Çalışanlar', sub: 'Ekle, pasife al, şifre sıfırla', to: 'Staff', owner: true },
      ],
    },
    {
      title: 'BEN',
      items: [
        // Çalışanda Profil sekmesi zaten bu ekran; menüde yalnız sahibe gösterilir.
        { icon: 'person-circle-outline', title: 'Kişisel bilgilerim', sub: 'Adın, telefonun, mesai saatlerin', to: 'MyProfile', owner: true },
        { icon: 'notifications-outline', title: 'Bildirimler', sub: 'İstekler, iptaller, hatırlatmalar', to: 'Notifications' },
      ],
    },
    {
      title: 'RAPORLAR',
      items: [{ icon: 'stats-chart-outline', title: 'İstatistikler', sub: 'Randevular, ciro, gelmeyenler', to: 'Stats' }],
    },
  ];

  return (
    <ScrollView contentContainerStyle={[s.content, { paddingBottom: bottomInset + spacing.xxxl }]}>
      <View style={s.head}>
        <Avatar name={session?.fullName ?? ''} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={typography.subtitle}>{session?.fullName}</Text>
          <Text style={typography.caption}>
            {session?.businessName} · {isOwner ? 'İşletme sahibi' : 'Çalışan'}
          </Text>
        </View>
      </View>

      <AccountSheet visible={accountsOpen} onClose={() => setAccountsOpen(false)} />

      {groups.map((g) => {
        const rows = g.items.filter((i) => !i.owner || isOwner);
        if (!rows.length) return null;
        return (
          <View key={g.title} style={{ gap: spacing.sm }}>
            <Text style={typography.eyebrow} accessibilityRole="header">
              {g.title}
            </Text>
            <View style={s.card}>
              {rows.map((i, index) => (
                <MenuRow
                  key={i.to}
                  icon={i.icon}
                  title={i.title}
                  sub={i.sub}
                  last={index === rows.length - 1}
                  onPress={() => go(i.to, i.params)}
                />
              ))}
            </View>
          </View>
        );
      })}

      <View style={{ gap: spacing.sm }}>
        <Text style={typography.eyebrow} accessibilityRole="header">
          GÖRÜNÜM
        </Text>
        <View style={s.paddedCard}>
          <ThemePicker />
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <Text style={typography.eyebrow} accessibilityRole="header">
          HESAP
        </Text>
        <View style={s.card}>
          <MenuRow
            icon="swap-horizontal-outline"
            title={`Hesap değiştir${accounts.length > 1 ? ` (${accounts.length})` : ''}`}
            sub="Bu telefondaki hesaplar"
            onPress={() => setAccountsOpen(true)}
          />
          <MenuRow icon="log-out-outline" title="Çıkış yap" sub="Hesabı bu telefondan kaldır" textTone={colors.ink} last onPress={logout} />
        </View>
      </View>

      <View style={s.legal}>
        <View style={s.legalRow}>
          <Text style={[typography.caption, s.legalLink]} accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)}>
            Gizlilik ve KVKK
          </Text>
          <Text style={typography.caption}> · </Text>
          <Text style={[typography.caption, s.legalLink]} accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)}>
            Kullanım koşulları
          </Text>
        </View>
        <Text style={[typography.caption, s.deleteLink]} accessibilityRole="link" onPress={() => go('DeleteAccount')}>
          Hesabı sil
        </Text>
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  content: { padding: spacing.lg, gap: spacing.xl },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  paddedCard: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 60, paddingHorizontal: spacing.lg },
  iconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: spacing.lg + 36 + spacing.md },
  legal: { alignItems: 'center', marginTop: spacing.sm },
  legalRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' },
  legalLink: { textDecorationLine: 'underline', paddingVertical: 12, minHeight: 44, textAlignVertical: 'center' },
  deleteLink: { color: colors.danger, minHeight: 44, marginTop: spacing.lg, paddingVertical: 12, textAlignVertical: 'center' },
}));
