import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Empty, ErrorView, Screen, SectionTitle } from '../../components/ui';
import { StatsSkeleton } from '../../components/Skeleton';
import { money } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { DONEMLER, useStats } from '../../viewmodels/useStats';
import { UPGRADE_TEXT } from '../../core/plan';
import { SHOW_PLANS } from '../../core/config';
import { usePlan } from '../../viewmodels/usePlan';
import { useNavigation } from '@react-navigation/native';
import { useSession } from '../../context/SessionContext';

const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const GUN_UZUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

const AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** "2026-06" → "Haziran 2026" */
function ayEtiketi(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return AY_ADLARI[m - 1] ? `${AY_ADLARI[m - 1]} ${y}` : month;
}

/** Geçmiş randevuların özeti: toplamlar, aylara göre ciro, ekip ve en çok yapılan hizmetler. */
export function StatsScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const res = useStats();
  const plan = usePlan();
  const nav = useNavigation<any>();
  const { isOwner: sahip } = useSession();
  const { donem, setDonem, staffId, setStaffId, ekip, isOwner } = res;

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
              style={({ pressed }) => [s.segment, on && s.segmentActive, pressed && { opacity: 0.7 }]}
            >
              <Text style={[typography.eyebrow, on && s.segmentTextActive]}>{seg.label}</Text>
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

  if (plan.ready && !plan.statsAllowed) {
    if (!SHOW_PLANS) {
      return (
        <Screen>
          <Empty icon="stats-chart-outline" title="İstatistikler bu hesapta kapalı" />
        </Screen>
      );
    }
    return (
      <Screen>
        <Empty icon="lock-closed-outline" title="İstatistikler Pro pakette" text={UPGRADE_TEXT} />
        {sahip ? <Button label="Paketleri gör" icon="ribbon-outline" onPress={() => nav.navigate('Plan')} /> : null}
      </Screen>
    );
  }
  if (res.loading && !res.data) return <StatsSkeleton />;
  if (res.error && !res.data) return <ErrorView message={res.error} onRetry={res.reload} />;
  const data = res.data;
  if (!data) return null;

  const t = data.totals;
  const bos = t.completedCount + t.noShowCount + t.canceledCount + t.rejectedCount === 0;

  // Ayları en yeniden eskiye sırala (vitrine: en güncel ay üstte)
  const monthsSorted = [...data.months].sort((a, b) => b.month.localeCompare(a.month));
  const enYuksek = monthsSorted.reduce((max, m) => Math.max(max, m.revenue), 0);

  return (
    <Screen refreshing={res.refreshing} onRefresh={res.refresh}>
      {secici}

      {bos ? (
        <Empty icon="stats-chart-outline" title={donem === 'hafta' ? 'Bu hafta henüz biten randevu yok' : 'Bu dönemde geçmiş randevu yok'} text="Tamamlanan randevular biriktikçe burada görünecek." />
      ) : (
        <>
          {/* 2x2 KPI Grid */}
          <View style={s.kpiGrid}>
            <KPICard label="Toplam Ciro" value={money(t.revenue)} valueColor={colors.done} />
            <KPICard label="Tamamlanan" value={String(t.completedCount)} />
            <KPICard
              label="Gelmeyen"
              value={String(t.noShowCount)}
              sub={`%${t.noShowPercent}`}
              subColor={colors.warning}
            />
            <KPICard label="İptal / Red" value={String(t.canceledCount + t.rejectedCount)} />
          </View>

          {/* Aylara Göre: yalnız birden çok ay varken anlamlı (hafta/bu ay tek satır olurdu) */}
          {monthsSorted.length > 1 ? (
          <View style={s.sectionCard}>
            <Text style={s.sectionHeader}>Aylara Göre</Text>
            {monthsSorted.map((m) => (
              <View key={m.month} style={s.monthRow}>
                <View style={s.monthHead}>
                  <Text style={[typography.caption, { flex: 1 }]}>{ayEtiketi(m.month)}</Text>
                  <Text style={typography.valueSm}>{money(m.revenue)}</Text>
                </View>
                <View style={s.track}>
                  <View
                    style={[
                      s.bar,
                      {
                        width: enYuksek > 0 ? `${Math.round((m.revenue / enYuksek) * 100)}%` : '0%',
                        backgroundColor: colors.brand2,
                      },
                    ]}
                  />
                </View>
                <Text style={s.monthSub}>
                  {m.completedCount} randevu{m.noShowCount > 0 ? ` · ${m.noShowCount} gelmeyen` : ''}
                </Text>
              </View>
            ))}
          </View>
          ) : null}

          {/* Yoğun Günler */}
          {data.weekdays && data.weekdays.length === 7 ? <YogunGunler days={data.weekdays} /> : null}

          {/* Ekip */}
          {data.staff.length > 0 ? (
            <>
              <SectionTitle title="Ekip" />
              <View style={s.sectionCard}>
                {data.staff.map((st, idx) => (
                  <View key={st.staffId} style={[s.row, idx !== data.staff.length - 1 && s.rowDivider]}>
                    <Text style={[typography.subtitle, { flex: 1 }]} numberOfLines={1}>{st.fullName}</Text>
                    <View style={s.rowEnd}>
                      <Text style={typography.subtitle}>{money(st.revenue)}</Text>
                      <Text style={typography.caption}>{st.completedCount} randevu</Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {/* En çok yapılan hizmetler */}
          {data.topServices.length > 0 ? (
            <>
              <SectionTitle title="En çok yapılan hizmetler" />
              <View style={s.sectionCard}>
                {data.topServices.map((svc, idx) => (
                  <View key={svc.serviceId} style={[s.row, idx !== data.topServices.length - 1 && s.rowDivider]}>
                    <Text style={[typography.subtitle, { flex: 1 }]} numberOfLines={1}>{svc.name}</Text>
                    <Text style={typography.subtitle}>{svc.count}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** 7 dikey çubuk (Pzt…Paz), en yoğun gün vurgulu. Hepsi 0 ise "henüz veri yok". */
function YogunGunler({ days }: { days: { dayOfWeek: number; count: number }[] }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const sirali = [...days].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  const max = sirali.reduce((m, d) => Math.max(m, d.count), 0);
  const enYogun = max > 0 ? sirali.find((d) => d.count === max) : undefined;

  return (
    <View style={s.sectionCard}>
      <View style={s.busyHeader}>
        <Text style={s.sectionHeader}>Yoğun Günler</Text>
        {enYogun && (
          <Text style={s.busyBadge}>En yoğun: {GUN_UZUN[enYogun.dayOfWeek - 1]}</Text>
        )}
      </View>
      {max === 0 ? (
        <Text style={[typography.caption, { marginTop: spacing.sm }]}>Henüz veri yok. Tamamlanan randevular biriktikçe en yoğun gün görünür.</Text>
      ) : (
        <View
          style={s.days}
          accessible
          accessibilityLabel={sirali.map((d) => `${GUN_UZUN[d.dayOfWeek - 1]} ${d.count} randevu`).join(', ')}
        >
          {sirali.map((d) => {
            const top = d === enYogun;
            const h = max > 0 ? Math.max(4, Math.round((d.count / max) * 100)) : 0;
            return (
              <View key={d.dayOfWeek} style={s.dayCol}>
                <Text
                  style={[
                    typography.eyebrow,
                    top ? { color: colors.brand2 } : { color: colors.muted },
                  ]}
                >
                  {d.count}
                </Text>
                <View style={s.dayTrack}>
                  <View
                    style={[
                      s.dayBar,
                      {
                        height: `${h}%`,
                        backgroundColor: top ? colors.brand2 : colors.soft,
                        borderTopLeftRadius: radius.sm,
                        borderTopRightRadius: radius.sm,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    typography.eyebrow,
                    top ? { color: colors.ink } : { color: colors.muted },
                  ]}
                >
                  {GUN_KISA[d.dayOfWeek - 1]}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function KPICard({
  label,
  value,
  valueColor,
  sub,
  subColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
  sub?: string;
  subColor?: string;
}) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <View style={s.kpiCard}>
      <Text style={[typography.eyebrow, { color: colors.muted }]}>{label}</Text>
      <Text style={[typography.valueLg, { color: valueColor ?? colors.ink }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {sub ? (
        <Text style={[typography.eyebrow, { color: subColor ?? colors.warning }]}>{sub}</Text>
      ) : null}
    </View>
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
      style={({ pressed }) => [s.chip, on && { backgroundColor: colors.brand2, borderColor: colors.brand2 }, pressed && { opacity: 0.8 }]}
    >
      <Text style={[typography.eyebrow, on && { color: colors.onBrand }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  head: { gap: spacing.sm },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.soft,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    padding: 4,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  segmentActive: {
    backgroundColor: colors.surface,
    shadowColor: colors.ink,
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  segmentTextActive: {
    color: colors.ink,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    maxWidth: 200,
  },
  // 2x2 KPI Grid
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  kpiCard: {
    flex: 1,
    minWidth: '48%',
    maxWidth: '50%',
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  // Section Card (Aylara Göre, Yoğun Günler, Ekip, Hizmetler)
  sectionCard: {
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  sectionHeader: {
    ...typography.eyebrow,
    color: colors.muted,
  },
  busyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  busyBadge: {
    ...typography.eyebrow,
    color: colors.brand2,
  },
  // Aylara Göre
  monthRow: {
    gap: spacing.xs,
  },
  monthHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
    overflow: 'hidden',
  },
  bar: {
    height: 6,
    borderRadius: radius.pill,
  },
  monthSub: {
    ...typography.caption,
  },
  // Ortak satır (ekip, hizmetler)
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    minHeight: 52,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowEnd: {
    alignItems: 'flex-end',
  },
  // Yoğun Günler
  days: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  dayTrack: {
    height: 72,
    width: '70%',
    justifyContent: 'flex-end',
    borderRadius: radius.sm,
    backgroundColor: colors.soft,
    overflow: 'hidden',
  },
  dayBar: {
    width: '100%',
    borderBottomLeftRadius: radius.sm,
    borderBottomRightRadius: radius.sm,
  },
}));

