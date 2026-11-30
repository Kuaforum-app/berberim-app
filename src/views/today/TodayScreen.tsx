import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppointmentActionSheets } from '../../components/AppointmentActionSheets';
import { ApprovalSheets } from '../../components/ApprovalSheets';
import { MenuButton } from '../../components/MenuDrawer';
import { SetupCard } from '../../components/SetupCard';
import { Avatar, Button, Empty, ErrorView, Loading, Screen, Sheet } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { addDays, hm, minutesText, money, todayIso } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { pickNext } from '../../core/today';
import type { Appointment } from '../../models/types';
import { BlockTimeSheet } from '../../views/manual/BlockTimeScreen';
import { useAppointmentActions } from '../../viewmodels/useAppointmentActions';
import { useApprovalFlow } from '../../viewmodels/useApprovalFlow';
import { useBusinessLink } from '../../viewmodels/useBusinessLink';
import { useEarlyClose } from '../../viewmodels/useEarlyClose';
import { useMyGaps } from '../../viewmodels/useMyGaps';
import { useProfileHint } from '../../viewmodels/useProfileHint';
import { useToday } from '../../viewmodels/useToday';
import { NextStrip } from './NextStrip';

/** Dakikada bir yenilenen "şu an" (akıştaki saat çizgisi ve "x dk sonra" için). */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const SHOWN: Appointment['status'][] = ['CONFIRMED', 'PENDING', 'COMPLETED', 'NO_SHOW'];

/**
 * Bugün: üstte işletme ve tarih + kısa istatistik satırı, altında "Günün akışı" (zaman çizgisi).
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
  const hint = useProfileHint();
  const [blockOpen, setBlockOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const link = useBusinessLink();
  const now = useNow();
  const gaps = useMyGaps(now);

  const hintReload = hint.silentReload;
  const gapsReload = gaps.silentReload;
  useFocusEffect(
    useCallback(() => {
      void silentReload();
      void hintReload();
    }, [silentReload, hintReload]),
  );
  // Randevular değişince (onay, taşıma, ekleme) boş saatler de tazelenir.
  useEffect(() => {
    if (data) void gapsReload();
  }, [data, gapsReload]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const today = todayIso();
  const d0 = new Date(`${today}T12:00:00`);
  const weekday = d0.toLocaleDateString('tr-TR', { weekday: 'long' });
  const dow = (iso: string) => new Date(`${iso}T12:00:00`).getDay() || 7; // 1 = Pzt … 7 = Paz
  const closedNote = closedDays.includes(dow(today)) ? 'bugün kapalı' : closedDays.includes(dow(addDays(today, 1))) ? 'yarın kapalı' : null;
  const dateLine = `${weekday.charAt(0).toLocaleUpperCase('tr')}${weekday.slice(1)}, ${d0.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}`;
  const trialDays =
    session?.trial && session.subscriptionEndsAt ? Math.max(0, Math.ceil((new Date(session.subscriptionEndsAt).getTime() - now) / 86400000)) : null;

  const items = data.todayAppointments.filter((a) => SHOWN.includes(a.status)).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const next = pickNext(data.todayAppointments, now, isOwner ? (session?.staffId ?? null) : null);
  const nextId = next?.appt.id;
  const closedToday = closedNote?.startsWith('bugün') ?? false;
  const nowIndex = items.findIndex((a) => new Date(a.startTime).getTime() > now);

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Screen padded={false} refreshing={refreshing} onRefresh={refresh}>
        {/* Başlık: işletme logosu, adı, tarih (+ bugün/yarın kapalıysa) + menü */}
        <View style={[s.header, { paddingTop: insets.top + spacing.sm }]}>
          <Avatar name={session?.businessName ?? ''} url={businessLogo} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={s.bizName} numberOfLines={1}>{session?.businessName ?? 'Bugün'}</Text>
            <Text style={typography.caption}>{dateLine}</Text>
          </View>
          <MenuButton color={colors.ink} />
        </View>

        {/* Sıradaki iş (kişinin kendisi) ve bugün kalan boş aralıkları */}
        {closedToday ? null : <NextStrip info={next} onOpen={act.select} />}
        {closedToday || gaps.gaps.length > 0 ? (
          <View style={s.gapsBox}>
            <Text style={s.section}>BOŞ SAATLERİN</Text>
            {closedToday ? (
              <Text style={typography.caption}>Bugün kapalı.</Text>
            ) : (
              <View style={s.pills} accessibilityLabel={`Boş saatlerin: ${gaps.gaps.map((g) => `${g.start} ile ${g.end} arası`).join(', ')}`}>
                {gaps.gaps.slice(0, 4).map((g) => (
                  <Text key={g.start} style={s.pill}>
                    {g.start}–{g.end}
                  </Text>
                ))}
                {gaps.gaps.length > 4 ? <Text style={[s.pill, s.pillMore]}>+{gaps.gaps.length - 4}</Text> : null}
              </View>
            )}
          </View>
        ) : null}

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

          {hint.visible ? (
            <View style={s.hintRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Profilin yüzde ${hint.percent} hazır, eksik: ${hint.gaps.map((g) => g.label).join(', ')}`}
                accessibilityHint="İşletme profilini açar"
                onPress={() => nav.navigate('Preview')}
                style={s.hintMain}
              >
                <Ionicons name="sparkles-outline" size={16} color={colors.green} />
                <View style={{ flex: 1 }}>
                  <Text style={s.hintTitle} numberOfLines={1}>
                    Profilin %{hint.percent} hazır · {hint.gaps.length} eksik
                  </Text>
                  <Text style={typography.caption} numberOfLines={1}>
                    {hint.gaps.map((g) => g.label).join(', ')}
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={16} color={colors.green} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Profil hatırlatmasını kapat" onPress={hint.dismiss} style={s.hintClose}>
                <Ionicons name="close" size={18} color={colors.muted} />
              </Pressable>
            </View>
          ) : null}

          <Text style={s.section}>GÜNÜN AKIŞI</Text>
          {items.length === 0 ? (
            <>
              <Empty title="Bugün için randevu yok" text="Müşteri gelirse + ile hemen yazabilirsin." />
              {!closedToday && link.url ? (
                <Button
                  label="Bugün boş yerin var · Linkini paylaş"
                  icon="share-social-outline"
                  variant="secondary"
                  small
                  onPress={() => Share.share({ message: `${link.name} için online randevu: ${link.url}` }).catch(() => undefined)}
                />
              ) : null}
            </>
          ) : (
            <View>
              {items.map((a, i) => (
                <React.Fragment key={a.id}>
                  {i === nowIndex ? <NowLine now={now} /> : null}
                  <FlowRow
                    a={a}
                    next={a.id === nextId}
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
          <Text style={[typography.caption, { marginTop: spacing.lg }]}>
            {[`%${Math.round(data.occupancyPercent)} dolu`, `${data.todayCount} randevu`, `${money(data.expectedTodayRevenue)} beklenen`, closedNote === 'yarın kapalı' ? 'yarın kapalı' : null]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {/* Yüzen + düğmesi son satırı örtmesin */}
          <View style={{ height: 72 }} />
        </View>
      </Screen>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ekle: randevu, saat blokla, mesaiyi bitir"
        onPress={() => setAddOpen(true)}
        style={({ pressed }) => [s.fab, { backgroundColor: colors.brand2 }, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name="add" size={30} color={colors.white} />
      </Pressable>

      <Sheet visible={addOpen} title="Ekle" onClose={() => setAddOpen(false)}>
        <Button
          label="Randevu ekle"
          icon="add"
          onPress={() => {
            setAddOpen(false);
            nav.navigate('ManualAppointment');
          }}
        />
        <Button
          label="Saat blokla"
          icon="lock-closed-outline"
          variant="secondary"
          onPress={() => {
            setAddOpen(false);
            // Bir pencere kapanırken diğeri açılırsa iOS ikincisini göstermez
            setTimeout(() => setBlockOpen(true), 350);
          }}
        />
        {early.gorunur ? (
          <Button
            label="Mesaiyi erken bitir"
            icon="moon-outline"
            variant="ghost"
            loading={early.busy}
            onPress={() => {
              setAddOpen(false);
              setTimeout(() => void early.bitir(), 350);
            }}
          />
        ) : null}
      </Sheet>

      <ApprovalSheets flow={flow} />
      <AppointmentActionSheets act={act} />
      {blockOpen ? <BlockTimeSheet visible date={today} onClose={() => setBlockOpen(false)} onDone={() => void silentReload()} /> : null}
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
  showStaff,
  last,
  onOpen,
  onApprove,
  onReject,
}: {
  a: Appointment;
  next: boolean;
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
  const stripe = pending ? colors.brand2 : next ? colors.teal : colors.green;
  const service = a.services.map((x) => x.name).join(' + ');
  const meta = done
    ? a.status === 'NO_SHOW'
      ? 'Gelmedi'
      : 'Bitti'
    : [`${hm(a.startTime)}–${hm(a.endTime)}`, showStaff ? a.staffName : null, a.totalPrice > 0 ? money(a.totalPrice) : null, a.customerRemindedAt ? 'hatırlatıldı ✓' : null, a.proposedStartTime ? `öneri ${hm(a.proposedStartTime)}` : null]
        .filter(Boolean)
        .join(' · ');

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
          <Text style={[typography.caption, { fontWeight: '700', color: colors.ink }, done && { color: colors.placeholder }]}>{minutesText(a.durationMinutes)}</Text>
        </View>
        <Text style={[typography.caption, pending && { color: colors.brand2, fontWeight: '600' }, next && { color: colors.tealInk, fontWeight: '600' }]}>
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
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  bizName: { fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  gapsBox: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.xs },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pill: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.tealInk,
    backgroundColor: colors.soft,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  pillMore: { color: colors.muted, backgroundColor: colors.neutralSoft },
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
  hintRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingLeft: spacing.md },
  hintMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48, paddingVertical: spacing.xs },
  hintTitle: { fontSize: 13, fontWeight: '700', color: colors.ink },
  hintClose: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1E33',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  staffRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
}));
