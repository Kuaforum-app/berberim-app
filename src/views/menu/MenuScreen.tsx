import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { AccountSheet } from '../../components/AccountList';
import { Avatar } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { PRIVACY_URL, SHOW_PLANS, SHOW_REVIEWS, TERMS_URL } from '../../core/config';
import { confirm } from '../../core/dialog';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { usePlan } from '../../viewmodels/usePlan';

type Icon = React.ComponentProps<typeof Ionicons>['name'];

type NavItem = { icon: Icon; title: string; sub: string; to: string; params?: object; owner?: boolean };

/** Kart içindeki tek satır: ikon (32dp yuvarlak zemin), başlık + alt yazı, sağda chevron, altta ikonun sağından başlayan ayırıcı. */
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
  const { colors, typography, preference, setPreference } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const go = (to: string, params?: object) => {
    onNavigate();
    nav.navigate(to, params);
  };
  const { session, isOwner, signOut, accounts } = useSession();
  const plan = usePlan();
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
        { icon: 'people-circle-outline', title: 'Müşteriler', sub: 'Kayıtlar, ziyaret analizi, hatırlatma', to: 'Customers' },
        { icon: 'layers-outline', title: 'Seans paketleri', sub: 'Çoklu seans ve paket takibi', to: 'SessionPackages' },
        { icon: 'wallet-outline', title: 'Kasa', sub: 'Gelir, gider, net kasa ve alacak', to: 'Cash', owner: true },
        { icon: 'megaphone-outline', title: 'Toplu duyuru', sub: 'Vitrin duyurusu ve müşteri bildirimi', to: 'Announcements', owner: true },
        ...(SHOW_REVIEWS ? [{ icon: 'star-outline' as const, title: 'Değerlendirmeler', sub: 'Müşteri puanları ve yorum yanıtları', to: 'Reviews' }] : []),
        { icon: 'cut-outline', title: 'Hizmetler ve fiyatlar', sub: 'Müşterilerin seçtiği liste', to: 'Services', owner: true },
        { icon: 'people-outline', title: 'Personel', sub: 'Ekle, pasife al, şifre sıfırla', to: 'Staff', owner: true },
        ...(SHOW_PLANS ? [{ icon: 'ribbon-outline' as const, title: 'Paketim', sub: 'Paketin ve sınırların', to: 'Plan', owner: true }] : []),
      ],
    },
    {
      title: 'BEN',
      items: [
        { icon: 'person-circle-outline', title: 'Kişisel bilgilerim', sub: 'Adın, telefonun, mesai saatlerin', to: 'MyProfile', owner: true },
      ],
    },
    {
      title: 'RAPORLAR',
      items: [...(SHOW_PLANS || plan.statsAllowed ? [{ icon: 'stats-chart-outline' as const, title: 'İstatistikler', sub: 'Randevular, ciro, gelmeyenler', to: 'Stats' }] : [])],
    },
  ];

  return (
    <ScrollView contentContainerStyle={[s.content, { paddingBottom: bottomInset + spacing.xxxl }]}>
      <View style={s.head}>
        <Avatar name={session?.fullName ?? ''} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={typography.subtitle}>{session?.fullName}</Text>
          <Text style={typography.caption}>
            {session?.businessName} · {isOwner ? 'İşletme sahibi' : 'Personel'}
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
          <View style={{ gap: spacing.sm }}>
            <View style={s.segmentedControl}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: preference === 'light' }}
                onPress={() => setPreference('light')}
                style={({ pressed }) => [
                  s.segment,
                  preference === 'light' && s.segmentActive,
                  pressed && preference !== 'light' && { backgroundColor: colors.soft },
                ]}
              >
                <View style={s.segmentContent}>
                  <Ionicons name="sunny-outline" size={16} color={preference === 'light' ? colors.onBrand : colors.muted} />
                  <Text style={[s.segmentText, preference === 'light' && s.segmentTextActive]}>Açık</Text>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: preference === 'dark' }}
                onPress={() => setPreference('dark')}
                style={({ pressed }) => [
                  s.segment,
                  preference === 'dark' && s.segmentActive,
                  pressed && preference !== 'dark' && { backgroundColor: colors.soft },
                ]}
              >
                <View style={s.segmentContent}>
                  <Ionicons name="moon-outline" size={16} color={preference === 'dark' ? colors.onBrand : colors.muted} />
                  <Text style={[s.segmentText, preference === 'dark' && s.segmentTextActive]}>Koyu</Text>
                </View>
              </Pressable>
            </View>
            <Text style={typography.caption}>Koyu mod akşam ve loş salonda gözü yormaz.</Text>
          </View>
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
          <MenuRow icon="log-out-outline" title="Çıkış yap" sub="Hesabı bu telefondan kaldır" textTone={colors.danger} last onPress={logout} />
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
  content: { padding: spacing.lg, gap: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  paddedCard: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingHorizontal: spacing.md, paddingVertical: 10 },
  iconWrap: { width: 32, height: 32, borderRadius: radius.pill, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: spacing.md + 32 + spacing.md },
  legal: { alignItems: 'center', marginTop: spacing.sm },
  legalRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' },
  legalLink: { textDecorationLine: 'underline', paddingVertical: 12, minHeight: 44, textAlignVertical: 'center' },
  deleteLink: { color: colors.danger, minHeight: 44, marginTop: spacing.lg, paddingVertical: 12, textAlignVertical: 'center' },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.soft,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
  },
  segment: {
    flex: 1,
    borderRadius: radius.pill,
    paddingVertical: 6,
  },
  segmentActive: {
    backgroundColor: colors.brand2,
  },
  segmentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
  },
  segmentTextActive: {
    color: colors.onBrand,
  },
}));
