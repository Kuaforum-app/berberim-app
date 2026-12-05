import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { Empty, ErrorView, Loading, Screen, SectionTitle } from '../../components/ui';
import { money } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { DONEMLER, useStats } from '../../viewmodels/useStats';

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
              style={({ pressed }) => [s.segment, on && { backgroundColor: colors.surface }, pressed && { opacity: 0.7 }]}
            >
              <Text style={[typography.eyebrow, on && { color: colors.ink }]}>{seg.label}</Text>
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
          {/* İstatistik satırı: 4 sütun, üst/alt çizgi, aralarına dikey çizgi */}
          <View style={s.statsRow}>
            <Stat value={String(t.completedCount)} label="Tamamlanan" />
            <Stat value={money(t.revenue)} label="Ciro" />
            <Stat value={String(t.noShowCount)} label="Gelmeyen" sub={`%${t.noShowPercent}`} />
            <Stat value={String(t.canceledCount + t.rejectedCount)} label="İptal/Red" last />
          </View>

          {/* Aylara göre */}
          <SectionTitle title="Aylara göre" />
          <View style={s.sectionContent}>
            {data.months.map((m) => (
              <View key={m.month} style={s.monthRow}>
                <View style={s.monthHead}>
                  <Text style={[typography.subtitle, { flex: 1 }]}>{ayEtiketi(m.month)}</Text>
                  <Text style={typography.subtitle}>{money(m.revenue)}</Text>
                </View>
                <View style={s.track}>
                  <View style={[s.bar, { width: enYuksek > 0 ? `${Math.round((m.revenue / enYuksek) * 100)}%` : '0%' }]} />
                </View>
                <Text style={typography.caption}>{m.completedCount} randevu{m.noShowCount > 0 ? ` · ${m.noShowCount} gelmeyen` : ''}</Text>
              </View>
            ))}
          </View>

          {/* Yoğun günler */}
          {data.weekdays && data.weekdays.length === 7 ? <YogunGunler days={data.weekdays} /> : null}

          {/* Ekip */}
          {data.staff.length > 0 ? (
            <>
              <SectionTitle title="Ekip" />
              <View style={s.sectionContent}>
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
              <View style={s.sectionContent}>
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
    <>
      <SectionTitle title="Yoğun günler" />
      <View style={s.sectionContent}>
        {max === 0 ? (
          <Text style={typography.caption}>Henüz veri yok. Tamamlanan randevular biriktikçe en yoğun gün görünür.</Text>
        ) : (
          <>
            <Text style={typography.caption}>
              En yoğun gün: <Text style={{ color: colors.ink, fontWeight: '600' }}>{GUN_UZUN[enYogun!.dayOfWeek - 1]}</Text>
            </Text>
            <View style={s.days} accessible accessibilityLabel={sirali.map((d) => `${GUN_UZUN[d.dayOfWeek - 1]} ${d.count} randevu`).join(', ')}>
              {sirali.map((d) => {
                const top = d === enYogun;
                return (
                  <View key={d.dayOfWeek} style={s.dayCol}>
                    <Text style={[typography.caption, top && { color: colors.ink, fontWeight: '600' }]}>{d.count}</Text>
                    <View style={s.dayTrack}>
                      <View style={[s.dayBar, { height: `${Math.max(4, Math.round((d.count / max) * 100))}%`, backgroundColor: top ? colors.brand2 : colors.border }]} />
                    </View>
                    <Text style={[typography.eyebrow, top && { color: colors.ink }]}>{GUN_KISA[d.dayOfWeek - 1]}</Text>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </View>
    </>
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

function Stat({ value, label, sub, last }: { value: string; label: string; sub?: string; last?: boolean }) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <View style={[s.stat, !last && s.statDivider]}>
      <Text style={[s.statValue, { color: colors.ink }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={s.statLabel} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85}>
        {label}
      </Text>
      {sub ? (
        <Text style={[s.statLabel, { color: colors.faint }]} numberOfLines={1}>
          {sub}
        </Text>
      ) : null}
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
  // İstatistik satırı
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md
  },
  stat: {
    flex: 1,
    paddingHorizontal: spacing.xs,
    gap: spacing.xs
  },
  statDivider: {
    borderRightWidth: 1,
    borderRightColor: colors.border
  },
  statValue: {
    ...typography.valueLg,
  },
  statLabel: {
    ...typography.eyebrow,
    textTransform: 'none' as const,
    letterSpacing: 0,
    lineHeight: 15
  },
  // Bölüm içerikleri
  sectionContent: {
    gap: 0
  },
  // Aylara göre
  monthRow: {
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  monthHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm
  },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
    overflow: 'hidden'
  },
  bar: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.brand2
  },
  // Ortak satır (ekip, hizmetler)
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    minHeight: 52
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  rowEnd: {
    alignItems: 'flex-end'
  },
  // Yoğun günler
  days: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs
  },
  dayTrack: {
    height: 72,
    width: '70%',
    justifyContent: 'flex-end',
    borderRadius: radius.sm,
    backgroundColor: colors.soft,
    overflow: 'hidden'
  },
  dayBar: {
    width: '100%',
    borderRadius: radius.sm
  }
}));
