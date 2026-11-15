import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card, Empty, ErrorView, Loading, Screen, SectionTitle } from '../../components/ui';
import { request } from '../../core/api/client';
import { money } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { useSession } from '../../context/SessionContext';
import { getStaff } from '../../services/panelService';
import { useResource } from '../../viewmodels/useResource';
import type { StaffBrief } from '../../models/types';

interface StatsTotals {
  completedCount: number;
  noShowCount: number;
  canceledCount: number;
  rejectedCount: number;
  revenue: number;
  noShowPercent: number;
}
interface StatsMonth {
  month: string;
  completedCount: number;
  noShowCount: number;
  revenue: number;
}
interface StatsStaff {
  staffId: number;
  fullName: string;
  completedCount: number;
  noShowCount: number;
  revenue: number;
}
interface StatsService {
  serviceId: number;
  name: string;
  count: number;
}
interface Stats {
  from: string;
  to: string;
  totals: StatsTotals;
  months: StatsMonth[];
  staff: StatsStaff[];
  topServices: StatsService[];
}

/** `to` gönderilmez: sunucu bugünü kullanır. */
function getStats(from: string, staffId: number | null): Promise<Stats> {
  return request<Stats>('GET', `/api/panel/stats?from=${from}${staffId != null ? `&staffId=${staffId}` : ''}`);
}

const AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** "2026-06" → "Haziran 2026" */
function ayEtiketi(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return AY_ADLARI[m - 1] ? `${AY_ADLARI[m - 1]} ${y}` : month;
}

const DONEMLER = [
  { key: 'ay3', label: 'Son 3 ay' },
  { key: 'ay6', label: 'Son 6 ay' },
  { key: 'yil', label: 'Bu yıl' }
] as const;

type Donem = (typeof DONEMLER)[number]['key'];

/** Seçili dönemin başlangıç tarihi, 'YYYY-MM-DD'. */
function donemBasi(donem: Donem): string {
  const now = new Date();
  const d =
    donem === 'yil'
      ? new Date(now.getFullYear(), 0, 1)
      : new Date(now.getFullYear(), now.getMonth() - (donem === 'ay3' ? 2 : 5), 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Geçmiş randevuların özeti: toplamlar, aylara göre ciro, ekip ve en çok yapılan hizmetler. */
export function StatsScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const { isOwner } = useSession();
  const [donem, setDonem] = useState<Donem>('ay6');
  const [staffId, setStaffId] = useState<number | null>(null);
  const [ekip, setEkip] = useState<StaffBrief[]>([]);
  const from = donemBasi(donem);
  const res = useResource(() => getStats(from, isOwner ? staffId : null), [from, staffId, isOwner]);

  // Personel filtresi yalnız sahip için; liste gelmezse filtre hiç çizilmez.
  useEffect(() => {
    if (!isOwner) return;
    let iptal = false;
    getStaff()
      .then((list) => {
        if (!iptal) setEkip(list);
      })
      .catch(() => {});
    return () => {
      iptal = true;
    };
  }, [isOwner]);

  const secici = (
    <View style={s.head}>
      <View style={s.segmentRow}>
        {DONEMLER.map((seg) => {
          const on = donem === seg.key;
          return (
            <Pressable
              key={seg.key}
              accessibilityRole="button"
              accessibilityLabel={seg.label}
              accessibilityState={{ selected: on }}
              onPress={() => setDonem(seg.key)}
              style={({ pressed }) => [s.segment, on && { backgroundColor: colors.surface }, pressed && { opacity: 0.7 }]}
            >
              <Text style={[typography.caption, on && { color: colors.ink, fontWeight: '600' }]}>{seg.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {isOwner && ekip.length > 1 ? (
        <View style={s.chipRow}>
          <Chip label="Tüm ekip" on={staffId == null} onPress={() => setStaffId(null)} />
          {ekip.map((st) => (
            <Chip key={st.id} label={st.fullName} on={staffId === st.id} onPress={() => setStaffId(st.id)} />
          ))}
        </View>
      ) : null}
    </View>
  );

  if (res.loading && !res.data) return <Loading label="İstatistikler yükleniyor…" />;
  if (res.error && !res.data) return <ErrorView message={res.error} onRetry={res.reload} />;
  const data = res.data;
  if (!data) return null;

  const t = data.totals;
  const bos = t.completedCount + t.noShowCount + t.canceledCount + t.rejectedCount === 0;
  const enYuksek = data.months.reduce((max, m) => Math.max(max, m.revenue), 0);

  return (
    <Screen refreshing={res.refreshing} onRefresh={res.refresh}>
      {secici}

      {bos ? (
        <Empty icon="stats-chart-outline" title="Bu dönemde geçmiş randevu yok" text="Tamamlanan randevular biriktikçe burada görünecek." />
      ) : (
        <>
          <View style={s.grid}>
            <Kutu label="Tamamlanan" value={String(t.completedCount)} />
            <Kutu label="Ciro" value={money(t.revenue)} />
            <Kutu label="Gelmeyen" value={String(t.noShowCount)} sub={`%${t.noShowPercent}`} />
            <Kutu label="İptal + ret" value={String(t.canceledCount + t.rejectedCount)} />
          </View>

          <Card>
            <SectionTitle title="Aylara göre" />
            {data.months.map((m) => (
              <View key={m.month} style={s.monthRow}>
                <View style={s.monthHead}>
                  <Text style={[typography.body, { flex: 1 }]}>{ayEtiketi(m.month)}</Text>
                  <Text style={[typography.body, { fontWeight: '600' }]}>{money(m.revenue)}</Text>
                </View>
                <View style={s.track}>
                  <View style={[s.bar, { width: enYuksek > 0 ? `${Math.round((m.revenue / enYuksek) * 100)}%` : '0%' }]} />
                </View>
                <Text style={typography.caption}>{m.completedCount} randevu{m.noShowCount > 0 ? ` · ${m.noShowCount} gelmeyen` : ''}</Text>
              </View>
            ))}
          </Card>

          {data.staff.length > 0 ? (
            <Card>
              <SectionTitle title="Ekip" />
              {data.staff.map((st) => (
                <View key={st.staffId} style={s.row}>
                  <Text style={[typography.body, { flex: 1 }]} numberOfLines={1}>{st.fullName}</Text>
                  <View style={s.rowEnd}>
                    <Text style={[typography.body, { fontWeight: '600' }]}>{money(st.revenue)}</Text>
                    <Text style={typography.caption}>{st.completedCount} randevu</Text>
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          {data.topServices.length > 0 ? (
            <Card>
              <SectionTitle title="En çok yapılan hizmetler" />
              {data.topServices.map((svc) => (
                <View key={svc.serviceId} style={s.row}>
                  <Text style={[typography.body, { flex: 1 }]} numberOfLines={1}>{svc.name}</Text>
                  <Text style={[typography.body, { fontWeight: '600' }]}>{svc.count}</Text>
                </View>
              ))}
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={({ pressed }) => [s.chip, on && { backgroundColor: colors.green, borderColor: colors.green }, pressed && { opacity: 0.8 }]}
    >
      <Text style={[typography.caption, on && { color: colors.onBrand, fontWeight: '600' }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function Kutu({ label, value, sub }: { label: string; value: string; sub?: string }) {
  const { typography } = useTheme();
  const s = useStyles();
  return (
    <View style={s.box}>
      <Text style={typography.caption}>{label}</Text>
      <Text style={s.boxValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {sub ? <Text style={typography.caption}>{sub}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  head: { gap: spacing.sm },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.soft,
    borderRadius: radius.pill,
    padding: 4,
    gap: 4
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    maxWidth: 200
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  box: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  boxValue: { ...typography.title, color: colors.ink },
  monthRow: { gap: 4, paddingVertical: spacing.sm },
  monthHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.soft, overflow: 'hidden' },
  bar: { height: 8, borderRadius: radius.pill, backgroundColor: colors.green },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  rowEnd: { alignItems: 'flex-end' }
}));
