import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

import { Screen } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { radius, spacing } from '../../core/theme';
import * as owner from '../../services/ownerService';
import { usePlan } from '../../viewmodels/usePlan';
import { useResource } from '../../viewmodels/useResource';

const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
function tarih(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${AY[m - 1]} ${y}`;
}

/** Paketteki özellikler: [ad, Başlangıçta var mı]. Personel satırı ayrıca yazılır. */
const OZELLIKLER: [string, boolean][] = [
  ['Randevu ve takvim', true],
  ['İşletme sayfası', true],
  ['Fotoğraf gönderileri', true],
  ['Video gönderileri', true],
  ['İstatistikler', false],
  ['Sesle randevu', false],
];

/**
 * Paketim: mevcut paket, kullanım ve iki paketin karşılaştırması.
 * Bilerek satın alma düğmesi ya da dışarıya yönlendirme YOK: App Store 3.1.1 ve Google Play ödeme
 * kuralı, uygulama içi özelliği mağaza dışı ödemeye yönlendirmeyi yasaklar. Yükseltme uygulama dışında yapılır.
 */
export function PlanScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const { session } = useSession();
  const plan = usePlan();
  const staff = useResource(() => owner.getAllStaff(), [], 'staff');
  const aktif = staff.data?.filter((st) => st.active).length;
  const pro = plan.plan === 'PRO';
  // Hat açılmadan otomatik WhatsApp satırı gösterilmez (olmayan özellik vaat edilmesin).
  const ozellikler: [string, boolean][] = plan.whatsappAvailable ? [...OZELLIKLER, ['Otomatik WhatsApp onay ve hatırlatma', false]] : OZELLIKLER;

  function hucre(v: boolean, ad: string, metin?: string) {
    return (
      <View style={s.cell} accessibilityLabel={v ? ad : `${ad}: yok`}>
        {metin ? (
          <Text style={[typography.caption, v && s.strong]}>{metin}</Text>
        ) : v ? (
          <View style={s.dot} />
        ) : (
          <Ionicons name="close" size={18} color={colors.muted} />
        )}
      </View>
    );
  }

  return (
    <Screen refreshing={staff.refreshing} onRefresh={staff.refresh}>
      <View style={s.card}>
        <Text style={typography.caption}>Şu anki paketin</Text>
        <Text style={typography.title}>{pro ? 'Pro' : 'Başlangıç'}</Text>
        {session?.trial ? <Text style={[typography.caption, s.strong]}>Şu an deneme sürümündesin.</Text> : null}
        {pro ? (
          <Text style={typography.caption}>Her şey açık, personel sınırı yok.</Text>
        ) : plan.maxStaff != null ? (
          <View style={{ gap: spacing.xs }}>
            <View style={s.spread}>
              <Text style={typography.caption}>Personel kullanımı</Text>
              <Text style={typography.subtitle}>
                {aktif ?? '…'} / {plan.maxStaff} personel
              </Text>
            </View>
            <View style={s.bar}>
              <View style={[s.barFill, { width: `${Math.min(100, ((aktif ?? 0) / plan.maxStaff) * 100)}%` }]} />
            </View>
          </View>
        ) : null}
        <View style={s.spread}>
          <Text style={typography.caption}>{session?.trial ? 'Deneme bitiş tarihi' : 'Bitiş tarihi'}</Text>
          <Text style={typography.subtitle}>{tarih(session?.subscriptionEndsAt)}</Text>
        </View>
      </View>

      <Text style={[typography.subtitle, { marginTop: spacing.sm }]}>Paketleri karşılaştır</Text>
      <View style={[s.card, { padding: 0, gap: 0 }]}>
        <View style={[s.trow, s.thead]}>
          <Text style={[typography.eyebrow, { flex: 1.4 }]}>Özellik</Text>
          <View style={s.cell}>
            <Text style={typography.subtitle}>Başlangıç</Text>
            {!pro ? <Text style={typography.caption}>Mevcut</Text> : null}
          </View>
          <View style={[s.cell, s.proCol]}>
            <Text style={[typography.subtitle, { color: colors.brand2 }]}>Pro</Text>
            <Text style={typography.caption}>{pro ? 'Mevcut' : 'Önerilen'}</Text>
          </View>
        </View>
        <View style={s.trow}>
          <Text style={[typography.body, { flex: 1.4 }]}>Personel</Text>
          {hucre(true, 'Personel', 'En çok 2')}
          <View style={[s.cell, s.proCol]}>
            <Text style={[typography.caption, s.strong, { color: colors.brand2 }]}>Sınırsız</Text>
          </View>
        </View>
        {ozellikler.map(([o, bas]) => (
          <View key={o} style={s.trow}>
            <Text style={[typography.body, { flex: 1.4 }]}>{o}</Text>
            {hucre(bas, `Başlangıç, ${o}`)}
            <View style={[s.cell, s.proCol]}>
              <View style={s.dot} accessibilityLabel={`Pro, ${o}`} />
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  trow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingLeft: spacing.lg, borderTopWidth: 1, borderTopColor: c.border },
  thead: { borderTopWidth: 0, minHeight: 64 },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  proCol: { backgroundColor: c.soft },
  strong: { fontWeight: '700' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.brand2, marginHorizontal: 4 },
  spread: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bar: { height: 8, borderRadius: 4, backgroundColor: c.soft, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: c.brand2 },
}));
