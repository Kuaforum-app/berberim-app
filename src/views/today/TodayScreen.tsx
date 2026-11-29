import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppointmentActionSheets } from '../../components/AppointmentActionSheets';
import { ApprovalSheets } from '../../components/ApprovalSheets';
import { MenuButton } from '../../components/MenuDrawer';
import { SetupCard } from '../../components/SetupCard';
import { Avatar, Button, Empty, ErrorView, Loading, Screen } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { addDays, dayNumber, dayShort, hm, money, todayIso } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import type { Appointment } from '../../models/types';
import { BlockTimeSheet } from '../../views/manual/BlockTimeScreen';
import { useAppointmentActions } from '../../viewmodels/useAppointmentActions';
import { useApprovalFlow } from '../../viewmodels/useApprovalFlow';
import { useEarlyClose } from '../../viewmodels/useEarlyClose';
import { useToday } from '../../viewmodels/useToday';

/** Bugünden başlayan 7 gün (bugün en solda). */
function nextDays(today: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(today, i));
}

/** Dakikada bir yenilenen "şu an" (akıştaki saat çizgisi ve "x dk sonra" için). */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** "1 sa 25 dk sonra" gibi kısa metin. */
function untilText(startTime: string, now: number): string {
  const min = Math.round((new Date(startTime).getTime() - now) / 60000);
  if (min <= 0) return 'şimdi';
  if (min < 60) return `${min} dk sonra`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} sa ${m} dk sonra` : `${h} sa sonra`;
}

const SHOWN: Appointment['status'][] = ['CONFIRMED', 'PENDING', 'COMPLETED', 'NO_SHOW'];

/**
 * Bugün: üstte hafta şeridi + kısa istatistik satırı, altında "Günün akışı" (zaman çizgisi).
 * Satıra dokununca ya da basılı tutunca işlemler açılır (ara, hatırlat, saati değiştir, sil).
 */
export function TodayScreen() {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const nav = useNavigation<any>();
  const { session, isOwner } = useSession();
  const { data, loading, error, reload, refresh, refreshing, silentReload, closedDays, businessLogo } = useToday();
  const flow = useApprovalFlow();
  const act = useAppointmentActions();
  const early = useEarlyClose(() => void silentReload());
  const [blockOpen, setBlockOpen] = useState(false);
  const now = useNow();

  useFocusEffect(useCallback(() => void silentReload(), [silentReload]));

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const today = todayIso();
  const d0 = new Date(`${today}T12:00:00`);
  const weekday = d0.toLocaleDateString('tr-TR', { weekday: 'long' });
  const dateLine = `${weekday.charAt(0).toLocaleUpperCase('tr')}${weekday.slice(1)}, ${d0.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}`;
  const trialDays =
    session?.trial && session.subscriptionEndsAt ? Math.max(0, Math.ceil((new Date(session.subscriptionEndsAt).getTime() - now) / 86400000)) : null;

  const items = data.todayAppointments.filter((a) => SHOWN.includes(a.status)).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const nextId = items.find((a) => a.status === 'CONFIRMED' && new Date(a.endTime).getTime() > now)?.id;
  const nowIndex = items.findIndex((a) => new Date(a.startTime).getTime() > now);

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Screen
        padded={false}
        refreshing={refreshing}
        onRefresh={refresh}
        footer={
          <>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button label="Randevu ekle" icon="add" small onPress={() => nav.navigate('ManualAppointment')} style={{ flex: 1 }} />
              <Button label="Saat blokla" icon="lock-closed-outline" variant="secondary" small onPress={() => setBlockOpen(true)} style={{ flex: 1 }} />
            </View>
            {early.gorunur ? <Button label="Mesaiyi erken bitir" icon="moon-outline" variant="ghost" small onPress={early.bitir} loading={early.busy} /> : null}
          </>
        }
      >
        {/* Başlık: ay + menü */}
        <View style={[s.header, { paddingTop: insets.top + spacing.sm }]}>
          <Avatar name={session?.businessName ?? ''} url={businessLogo} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={s.bizName} numberOfLines={1}>{session?.businessName ?? 'Bugün'}</Text>
            <Text style={typography.caption}>{dateLine}</Text>
          </View>
          <MenuButton color={colors.ink} />
        </View>

        {/* Gün şeridi: bugün + sonraki 6 gün; başka güne dokununca Takvim o günle açılır */}
        <View style={s.week}>
          {nextDays(today).map((d) => {
            const on = d === today;
            const dow = new Date(`${d}T12:00:00`).getDay() || 7; // 1 = Pzt … 7 = Paz
            const closed = closedDays.includes(dow);
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityLabel={`${on ? 'Bugün' : `${dayShort(d)} ${dayNumber(d)}`}${closed ? ', kapalı gün' : ''}${on ? '' : ', takvimde aç'}`}
                onPress={() => (on ? undefined : nav.navigate('Calendar', { date: d }))}
                style={[s.day, closed && { backgroundColor: colors.dangerSoft }, on && (closed ? { backgroundColor: colors.danger } : s.dayOn)]}
              >
                <Text style={[s.dayName, closed && { color: colors.danger }, on && { color: colors.onBrand, opacity: 0.85 }]}>{dayShort(d)}</Text>
                <Text style={[s.dayNum, closed && { color: colors.danger }, on && { color: colors.onBrand }]}>{dayNumber(d)}</Text>
                {closed ? <Text style={[s.dayClosed, { color: on ? colors.onBrand : colors.danger }]}>kapalı</Text> : null}
              </Pressable>
            );
          })}
        </View>

        {/* İstatistik satırı */}
        <View style={s.stats}>
          <Stat value={String(data.todayCount)} label="randevu" />
          <Stat value={money(data.expectedTodayRevenue)} label="beklenen" />
          <Stat value={money(data.weekRevenue)} label={data.weekChangePercent == null ? 'bu hafta' : `hafta ${data.weekChangePercent >= 0 ? '+' : ''}${Math.round(data.weekChangePercent)}%`} />
          <Stat value={`%${Math.round(data.occupancyPercent)}`} label="dolu" last />
        </View>

        <View style={s.body}>
          {data.pendingCount > 0 ? (
            <Pressable accessibilityRole="button" onPress={() => nav.navigate('Requests')} style={s.pendingLink} hitSlop={6}>
              <Text style={[s.pendingText, { color: colors.brand2 }]}>
                {data.pendingCount} istek onay bekliyor
              </Text>
              <Ionicons name="arrow-forward" size={16} color={colors.brand2} />
            </Pressable>
          ) : null}

          {session && !session.subscriptionActive ? (
            <Text style={[s.notice, { color: colors.danger, backgroundColor: colors.dangerSoft }]}>Aboneliğin sona erdi; yeni randevu istekleri alınamıyor.</Text>
          ) : trialDays !== null ? (
            <Text style={[s.notice, { color: colors.warning, backgroundColor: colors.warningSoft }]}>Deneme süresi: {trialDays} gün kaldı.</Text>
          ) : null}

          <SetupCard />

          <Text style={s.section}>GÜNÜN AKIŞI</Text>
          {items.length === 0 ? (
            <Empty title="Bugün için randevu yok" text="Müşteri gelirse “Randevu ekle” ile hemen yazabilirsin." />
          ) : (
            <View>
              {items.map((a, i) => (
                <React.Fragment key={a.id}>
                  {i === nowIndex ? <NowLine now={now} /> : null}
                  <FlowRow
                    a={a}
                    next={a.id === nextId}
                    now={now}
                    showStaff={isOwner}
                    last={i === items.length - 1}
                    onOpen={() => act.select(a)}
                    onApprove={() => flow.startApprove(a)}
                    onReject={() => flow.startReject(a)}
                  />
                </React.Fragment>
              ))}
              {nowIndex === -1 ? <NowLine now={now} /> : null}
            </View>
          )}

          {isOwner && data.staffSummaries && data.staffSummaries.length > 1 ? (
            <>
              <Text style={[s.section, { marginTop: spacing.lg }]}>EKİP</Text>
              {data.staffSummaries.map((st) => (
                <View key={st.staffId} style={s.staffRow}>
                  <Avatar name={st.fullName} url={st.avatarUrl} size={32} />
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.body, { fontWeight: '600' }]}>{st.fullName}</Text>
                    <Text style={typography.caption}>
                      {st.todayCount} randevu · %{Math.round(st.occupancyPercent)} dolu
                    </Text>
                  </View>
                  <Text style={[typography.body, { fontWeight: '700' }]}>{money(st.todayRevenue)}</Text>
                </View>
              ))}
            </>
          ) : null}
        </View>
      </Screen>

      <ApprovalSheets flow={flow} />
      <AppointmentActionSheets act={act} />
      {blockOpen ? <BlockTimeSheet visible date={today} onClose={() => setBlockOpen(false)} onDone={() => void silentReload()} /> : null}
    </View>
  );
}

function Stat({ value, label, last }: { value: string; label: string; last?: boolean }) {
  const s = useStyles();
  return (
    <View style={[s.stat, !last && s.statDivider]}>
      <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={s.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Şu anki saat çizgisi. */
function NowLine({ now }: { now: number }) {
  const { colors } = useTheme();
  const s = useStyles();
  const t = new Date(now);
  const label = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
  return (
    <View style={s.nowRow} accessibilityLabel={`Şu an ${label}`}>
      <Text style={[s.nowText, { color: colors.brand2 }]}>{label}</Text>
      <View style={[s.nowDot, { backgroundColor: colors.brand2 }]} />
      <View style={[s.nowLine, { backgroundColor: colors.brand2 }]} />
    </View>
  );
}

/** Akış satırı: saat · renkli şerit · müşteri/hizmet · fiyat. Bekleyende Onayla / Başka saat. */
function FlowRow({
  a,
  next,
  now,
  showStaff,
  last,
  onOpen,
  onApprove,
  onReject,
}: {
  a: Appointment;
  next: boolean;
  now: number;
  showStaff: boolean;
  last: boolean;
  onOpen: () => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const pending = a.status === 'PENDING';
  const done = a.status === 'COMPLETED' || a.status === 'NO_SHOW';
  const stripe = pending ? colors.brand2 : next ? '#1F9E92' : colors.green;
  const service = a.services.map((x) => x.name).join(' + ');
  const meta = done
    ? a.status === 'NO_SHOW'
      ? 'Gelmedi'
      : 'Bitti'
    : [`${a.durationMinutes} dk`, showStaff ? a.staffName : null, next ? `sıradaki, ${untilText(a.startTime, now)}` : null, a.customerRemindedAt ? 'hatırlatıldı ✓' : null].filter(Boolean).join(' · ');

  return (
    <Pressable
      onPress={onOpen}
      onLongPress={onOpen}
      delayLongPress={300}
      accessibilityRole="button"
      accessibilityLabel={`${hm(a.startTime)}, ${a.customerName}, ${service}${pending ? ', onay bekliyor' : ''}`}
      accessibilityHint="İşlemler için dokun ya da basılı tut"
      style={({ pressed }) => [s.row, !last && s.rowDivider, pressed && { backgroundColor: colors.neutralSoft }]}
    >
      <Text style={[s.time, done && { color: colors.placeholder }, pending && { color: colors.brand2 }]}>{hm(a.startTime)}</Text>
      <View style={[s.stripe, { backgroundColor: done ? colors.border : stripe }, pending && s.stripeDashed]} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Text style={[typography.body, { fontWeight: '700', flex: 1 }, done && { color: colors.placeholder, textDecorationLine: 'line-through' }]} numberOfLines={1}>
            {service} · {a.customerName}
          </Text>
          <Text style={[typography.body, { fontWeight: '700' }, done && { color: colors.placeholder }]}>{money(a.totalPrice)}</Text>
        </View>
        <Text style={[typography.caption, pending && { color: colors.brand2, fontWeight: '600' }, next && { color: '#17766D', fontWeight: '600' }]}>
          {pending ? 'Onay bekliyor' : meta}
        </Text>
        {pending ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <Button label="Başka saat" variant="secondary" small onPress={onReject} />
            <Button label="Onayla" small onPress={onApprove} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  bizName: { fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  week: { flexDirection: 'row', paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: 2 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: radius.md, gap: 3, minHeight: 48, justifyContent: 'center' },
  dayOn: { backgroundColor: colors.green },
  dayName: { fontSize: 11, fontWeight: '600', color: colors.muted },
  dayNum: { fontSize: 15, fontWeight: '700', color: colors.ink },
  dayClosed: { fontSize: 9, fontWeight: '700', marginTop: -2 },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, paddingVertical: spacing.md },
  stat: { flex: 1, paddingHorizontal: spacing.md, gap: 1 },
  statDivider: { borderRightWidth: 1, borderRightColor: colors.border },
  statValue: { fontSize: 16, fontWeight: '800', color: colors.ink },
  statLabel: { fontSize: 11, color: colors.muted },
  body: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm },
  pendingLink: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 },
  pendingText: { fontSize: 14, fontWeight: '700' },
  notice: { fontSize: 13, padding: spacing.sm, borderRadius: radius.sm, overflow: 'hidden' },
  section: { fontSize: 11, fontWeight: '700', letterSpacing: 1, color: colors.muted, marginTop: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.sm + 2, minHeight: 52 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  time: { width: 42, fontSize: 13, fontWeight: '800', color: colors.ink, paddingTop: 1 },
  stripe: { width: 3, borderRadius: 2 },
  stripeDashed: { opacity: 0.6 },
  nowRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 2 },
  nowText: { width: 42, fontSize: 11, fontWeight: '800' },
  nowDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 2 },
  nowLine: { flex: 1, height: 1.5 },
  staffRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
}));
