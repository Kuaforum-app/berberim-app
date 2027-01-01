import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppointmentActionSheets } from '../../components/AppointmentActionSheets';
import { ApprovalSheets } from '../../components/ApprovalSheets';
import { BellButton } from '../../components/BellButton';
import { FreeSlotsSheet } from '../../components/FreeSlotsSheet';
import { MenuButton } from '../../components/MenuDrawer';
import { ProfileHintCard, SetupCard } from '../../components/SetupCard';
import { ReminderSheet } from '../../components/ReminderSheet';
import { VoiceSheet } from '../../components/VoiceSheet';
import { TodaySkeleton } from '../../components/Skeleton';
import { Avatar, Button, Empty, ErrorView, Screen, Sheet, Note, Pill, Chip } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { addDays, hm, minutesText, money, statusPrefix, todayIso } from '../../core/format';
import { SHOW_PLANS } from '../../core/config';
import { planNoteText } from '../../core/plan';
import { radius, spacing } from '../../core/theme';
import { pickNext } from '../../core/today';
import type { Appointment } from '../../models/types';
import { BlockTimeSheet } from '../../views/manual/BlockTimeScreen';
import { useAppointmentActions } from '../../viewmodels/useAppointmentActions';
import { useApprovalFlow } from '../../viewmodels/useApprovalFlow';
import { useBusinessLink } from '../../viewmodels/useBusinessLink';
import { useEarlyClose } from '../../viewmodels/useEarlyClose';
import { useMyGaps } from '../../viewmodels/useMyGaps';
import { usePendingCount } from '../../viewmodels/usePendingCount';
import { useProfileHint } from '../../viewmodels/useProfileHint';
import { useToday } from '../../viewmodels/useToday';
import { usePlan } from '../../viewmodels/usePlan';
import { isVoiceAvailable } from '../../viewmodels/useVoiceInput';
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

type GapItem = { start: string; end: string };

/** Erişilebilirlik metninde para: "1.250,50" (birim zaten cümlede geçiyor). */
const paraMetni = (n: number) => money(n).replace(' ₺', '');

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

/** Boşluk satırı. */
function GapRow({ gap, onPress }: { gap: GapItem; onPress: () => void }) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${gap.start} ile ${gap.end} arası boş, randevu ekle`}
      onPress={onPress}
      style={s.gapRow}
    >
      <Text style={[s.gapText, { color: colors.muted }]}>+ {gap.start}–{gap.end} boş</Text>
    </Pressable>
  );
}

/** Akış satırı. */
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
  const proposed = a.status === 'PENDING' && !!a.proposedStartTime;
  const pending = a.status === 'PENDING' && !proposed;
  const done = a.status === 'COMPLETED' || a.status === 'NO_SHOW';
  const stripeColor = pending ? colors.pending : next ? colors.brand2 : done ? colors.done : colors.border;
  const service = a.services.map((x) => x.name).join(' + ');
  const price = Number.isFinite(a.totalPrice) ? a.totalPrice : 0;
  const dimPrice = a.status === 'NO_SHOW' || a.status === 'CANCELED';
  return (
    <Pressable
      onPress={onOpen}
      onLongPress={onOpen}
      delayLongPress={300}
      accessibilityRole="button"
      accessibilityLabel={`${hm(a.startTime)}, ${a.customerName}, ${service}${price > 0 ? `, ${paraMetni(price)} lira` : ''}${pending ? ', onay bekliyor' : ''}`}
      accessibilityHint="İşlemler için dokun ya da basılı tut"
      style={({ pressed }) => [s.row, !last && s.rowDivider, pressed && { backgroundColor: colors.neutralSoft }]}
    >
      <Text style={[s.time, done && { color: colors.muted }]}>{hm(a.startTime)}</Text>
      <View style={[s.stripe, { backgroundColor: stripeColor }]} />
      <View style={[{ flex: 1, gap: spacing.xs }, done && { opacity: 0.55 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Text style={[typography.subtitle, { flex: 1 }]} numberOfLines={1}>
            {statusPrefix(a.status)}
            {a.customerName}
          </Text>
          {pending && <Pill label="Onay bekliyor" tone="pending" />}
          {proposed && <Pill label="Müşteri yanıtı bekleniyor" tone="accent" />}
        </View>
        <Text style={typography.caption} numberOfLines={1}>
          {service} · {minutesText(a.durationMinutes)}{showStaff && a.staffName ? ` · ${a.staffName}` : ''}
        </Text>
        {pending ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
            <Button label="Reddet" variant="ghost" small onPress={onReject} />
            <Button label="Onayla" small onPress={onApprove} />
          </View>
        ) : null}
      </View>
      {price > 0 ? (
        <View style={s.priceWrap}>
          <Text style={[s.price, dimPrice && { color: colors.muted }]} numberOfLines={1}>
            {money(price)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function TodayScreen() {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const nav = useNavigation<any>();
  const focused = useIsFocused();
  const { session, isOwner } = useSession();
  const [staffFilter, setStaffFilter] = useState<number | null>(null); // null = 'Herkes'

  const { data, loading, error, reload, refresh, refreshing, silentReload, closedDays, businessLogo, totals, appointments } = useToday(staffFilter);
  const flow = useApprovalFlow();
  const act = useAppointmentActions();
  const early = useEarlyClose(() => void silentReload());
  const hint = useProfileHint();
  const bell = usePendingCount();
  const [blockOpen, setBlockOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [slotsOpen, setSlotsOpen] = useState(false);
  const [flowAll, setFlowAll] = useState(false); // akış: varsayılan şimdinin çevresi (1 önce, 2 sonra)
  const link = useBusinessLink();
  const now = useNow();
  const gaps = useMyGaps(now, staffFilter ?? undefined);
  const blocked = addOpen || blockOpen || voiceOpen || slotsOpen || !!act.selected || !!act.moving || !!flow.approving || !!flow.rejecting || !focused;

  // Sesle randevu: cihazda tanıma servisi yoksa mikrofon düğmesi hiç görünmez.
  const [voiceAvailable] = useState(isVoiceAvailable);
  const plan = usePlan();
  const showVoice = voiceAvailable && (SHOW_PLANS || plan.voiceAllowed);

  const hintReload = hint.silentReload;
  const gapsReload = gaps.silentReload;
  const bellReload = bell.silentReload;
  useFocusEffect(
    useCallback(() => {
      void silentReload();
      void hintReload();
      void bellReload();
    }, [silentReload, hintReload, bellReload]),
  );
  useEffect(() => {
    if (data) void gapsReload();
  }, [data, gapsReload]);

  // Seçili personel veri yenilendiğinde listede yoksa filtreyi sıfırla
  useEffect(() => {
    if (staffFilter != null && data?.staffSummaries) {
      const exists = data.staffSummaries.some((st) => st.staffId === staffFilter);
      if (!exists) setStaffFilter(null);
    }
  }, [data?.staffSummaries, staffFilter]);

  const today = todayIso();
  const items = useMemo(
    () => (appointments ?? []).filter((a) => SHOWN.includes(a.status)).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [appointments],
  );
  const nowIndex = useMemo(() => items.findIndex((a) => new Date(a.startTime).getTime() > now), [items, now]);
  // Akış penceresi: bir önceki (ya da süren) + sıradaki 2; "Tümünü gör" ile hepsi
  const flowEnd = flowAll ? items.length : Math.min(items.length, Math.max(0, (nowIndex === -1 ? items.length : nowIndex) - 1) + 3);
  const flowStart = flowAll ? 0 : Math.max(0, flowEnd - 3);

  if (loading && !data) return <TodaySkeleton />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const d0 = new Date(`${today}T12:00:00`);
  const weekday = d0.toLocaleDateString('tr-TR', { weekday: 'long' });
  const dow = (iso: string) => new Date(`${iso}T12:00:00`).getDay() || 7;
  const closedNote = closedDays.includes(dow(today)) ? 'bugün kapalı' : closedDays.includes(dow(addDays(today, 1))) ? 'yarın kapalı' : null;
  const dateLine = `${weekday.charAt(0).toLocaleUpperCase('tr')}${weekday.slice(1)}, ${d0.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}${closedNote ? ` · ${closedNote}` : ''}`;
  // Bitiş günü dahil geçerli: son gün 0.
  const daysLeft = session?.subscriptionEndsAt
    ? Math.round((new Date(`${session.subscriptionEndsAt}T12:00:00`).getTime() - d0.getTime()) / 86400000)
    : null;
  const planNote = planNoteText({ showPlans: SHOW_PLANS, daysLeft, trial: !!session?.trial, isOwner, autoRenew: session?.autoRenew });
  const pickNextStaffId = staffFilter ?? (isOwner ? (session?.staffId ?? null) : null);
  const next = pickNext(data.todayAppointments, now, pickNextStaffId);
  const nextId = next?.appt.id;
  const closedToday = closedNote?.startsWith('bugün') ?? false;
  const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
  const apptMin = (x: Appointment) => {
    const t = new Date(x.startTime);
    return t.getHours() * 60 + t.getMinutes();
  };
  // Boşluklar tek personelin takviminden gelir; 'Herkes' görünümünde (çok personel) yanıltır, gösterilmez
  const freeGaps: GapItem[] = closedToday || (staffFilter === null && (data.staffSummaries?.length ?? 0) > 1) ? [] : gaps.gaps.map((g) => ({ start: g.start, end: g.end }));
  const gapsBetween = (from: number, to: number) => freeGaps.filter((g) => toMin(g.start) >= from && toMin(g.start) < to);
  const nowMin = new Date(now).getHours() * 60 + new Date(now).getMinutes();
  const multiStaff = (data.staffSummaries?.length ?? 0) > 1;
  const addAt = (time: string) => nav.navigate('ManualAppointment', { date: today, time, staffId: staffFilter ?? undefined });

  // Personel seçici (sadece sahip ve çoklu personel varsa)
  const showStaffSelector = isOwner && multiStaff;
  const staffChips = !showStaffSelector || !data.staffSummaries
    ? []
    : [
      { staffId: null as number | null, label: 'Herkes', count: data.todayAppointments.length },
      ...data.staffSummaries.map((st) => ({
        staffId: st.staffId,
        label: st.staffId === session?.staffId ? 'Ben' : st.fullName,
        count: st.todayCount,
      })),
    ];

  // Satırlarda personel adı gösterimi: sadece sahip, çoklu personel ve filtre yoksa
  const showStaffInRows = isOwner && multiStaff && staffFilter == null;

  // Progress hesaplamaları
  const bugunPct = totals.count > 0 ? Math.round((totals.completedCount / totals.count) * 100) : 0;
  const kazancPct = totals.total > 0 ? Math.round((totals.completed / totals.total) * 100) : 0;

  const notice =
          session && !session.subscriptionActive ? (
            <Note
              icon="alert-circle-outline"
              tone="danger"
              text={SHOW_PLANS ? 'Aboneliğin sona erdi; yeni istek alınamıyor.' : 'Şu an yeni istek alınamıyor.'}
            />
          ) : session?.setupCompleted !== true ? (
            <SetupCard />
          ) : hint.visible ? (
            <ProfileHintCard gaps={hint.gaps} total={hint.total} onPress={() => nav.navigate('Preview')} onHide={hint.dismiss} />
          ) : planNote !== null ? (
            <Note
              icon="time-outline"
              tone="warning"
              text={planNote}
              actionLabel={isOwner ? 'Paketim' : undefined}
              onPress={isOwner ? () => nav.navigate('Plan') : undefined}
            />
          ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Screen padded={false} refreshing={refreshing} onRefresh={() => { void refresh(); void bellReload(); }}>
        {/* 1) Başlık */}
        <View style={[s.header, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg }]}>
          <View style={{ flex: 1 }}>
            <Text style={typography.display} accessibilityRole="header">Bugün</Text>
            <Text style={typography.caption}>{dateLine}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Avatar name={session?.businessName ?? ''} url={businessLogo} size={40} />
            <BellButton count={bell.count} onPress={() => nav.navigate('Notifications')} />
            <MenuButton color={colors.ink} />
          </View>
        </View>

        {/* 1b) Personel seçici: kartların üstünde (vitrin) */}
        {showStaffSelector && (
          <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.sm }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {staffChips.map((chip) => (
                <Chip
                  key={chip.staffId ?? 'all'}
                  label={`${chip.label} · ${chip.count}`}
                  selected={staffFilter === chip.staffId}
                  onPress={() => setStaffFilter(chip.staffId)}
                />
              ))}
            </ScrollView>
          </View>
        )}

        {/* 2) İki büyük kart: bugünün randevusu · kazanç */}
        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.sm }}>
          <View style={s.statsRow}>
            <View
              style={s.statCard}
              accessible
              accessibilityLabel={`Bugün ${totals.count} randevu, ${totals.completedCount} bitti, ${totals.remaining} kaldı${totals.noShowCount > 0 ? `, ${totals.noShowCount} gelmedi` : ''}`}
            >
              <Text style={s.cardLabel}>BUGÜN</Text>
              <Text style={s.cardValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                {totals.count}
              </Text>
              <Text style={s.cardFoot} numberOfLines={2}>
                {totals.completedCount} bitti · {totals.remaining} kaldı
              </Text>
              <View style={s.progressTrack}>
                <View style={[s.progressFill, { width: `${bugunPct}%`, backgroundColor: colors.brand2 }]} />
              </View>
            </View>
            <View
              style={s.statCard}
              accessible
              accessibilityLabel={`Kazanç ${paraMetni(totals.completed)} lira${totals.total > 0 ? `, ${paraMetni(totals.total)} lira bekleniyor` : ', henüz fiyatlı randevu yok'}`}
            >
              <Text style={s.cardLabel}>KAZANÇ</Text>
              <Text
                style={[s.cardValue, { color: colors.done }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
              >
                {money(totals.completed)}
              </Text>
              <Text style={s.cardFoot} numberOfLines={2}>
                {totals.total > 0 ? `${money(totals.total)} bekleniyor` : 'Henüz fiyatlı randevu yok'}
              </Text>
              <View style={s.progressTrack}>
                <View style={[s.progressFill, { width: `${kazancPct}%`, backgroundColor: colors.done }]} />
              </View>
            </View>
          </View>
          {data.pendingCount > 0 ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`${data.pendingCount} istek onay bekliyor, isteklere git`}
              onPress={() => nav.navigate('Requests')}
              style={s.pendingLink}
            >
              <Text style={[typography.body, { color: colors.pending }]} numberOfLines={1}>
                {data.pendingCount} istek onay bekliyor →
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* 3) Tek duyuru (yoksa boş blok da yok) */}
        {notice ? <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.md }}>{notice}</View> : null}

        {/* 4) Sıradaki kart */}
        {/* Yalnız süren randevu varken (ara + tamamla); sıradakiler zaten akışta */}
        {!closedToday && next?.inProgress ? <NextStrip info={next} onOpen={act.select} onComplete={(a) => act.setStatus(a, 'COMPLETED')} /> : null}

        {/* 6) Günün akışı */}
        <View style={[s.sectionRow, { paddingHorizontal: spacing.lg }]}>
          <Text style={s.sectionLabel} accessibilityRole="header">
            GÜNÜN AKIŞI
          </Text>
          <Text style={s.sectionMeta} numberOfLines={1}>
            {items.length} randevu · {money(totals.completed)} alındı
          </Text>
        </View>
        <View style={{ paddingHorizontal: spacing.lg }}>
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
            <View style={s.flowCard}>
              {items.map((a, i) => i < flowStart || i >= flowEnd ? null : (
                <React.Fragment key={a.id}>
                  {/* Şimdi çizgisi bu aralıktaki boşluklarla saat sırasına göre yerleşir */}
                  {gapsBetween(i === 0 ? 0 : apptMin(items[i - 1]), apptMin(a))
                    .filter((g) => i !== nowIndex || toMin(g.start) < nowMin)
                    .map((g) => (
                      <GapRow key={`g${g.start}`} gap={g} onPress={() => addAt(g.start)} />
                    ))}
                  {i === nowIndex ? <NowLine now={now} /> : null}
                  {i === nowIndex
                    ? gapsBetween(i === 0 ? 0 : apptMin(items[i - 1]), apptMin(a))
                        .filter((g) => toMin(g.start) >= nowMin)
                        .map((g) => <GapRow key={`g${g.start}`} gap={g} onPress={() => addAt(g.start)} />)
                    : null}
                  <FlowRow
                    a={a}
                    next={a.id === nextId}
                    showStaff={showStaffInRows}
                    last={i === items.length - 1}
                    onOpen={() => act.select(a)}
                    onApprove={() => flow.startApprove(a)}
                    onReject={() => flow.startReject(a)}
                  />
                </React.Fragment>
              ))}
              {nowIndex === -1 ? <NowLine now={now} /> : null}
              {flowEnd === items.length
                ? gapsBetween(items.length ? apptMin(items[items.length - 1]) : 0, 24 * 60).map((g) => (
                    <GapRow key={`g${g.start}`} gap={g} onPress={() => addAt(g.start)} />
                  ))
                : null}
              {items.length > 3 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setFlowAll((v) => !v)}
                  style={({ pressed }) => [{ paddingVertical: spacing.md, alignItems: 'center' }, pressed && { opacity: 0.6 }]}
                >
                  <Text style={[typography.link, { color: colors.brand2 }]}>
                    {flowAll ? 'Şimdinin çevresini göster' : `Tümünü gör (${items.length})`}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </View>

        <View style={{ height: spacing.lg }} />
      </Screen>

      {/* 7) Alt şerit: alt menünün hemen üstünde sabit [Sesle] [+ Ekle]; listenin üstüne binmez */}
      <View style={s.actionBar}>
        <View style={s.actionPill}>
        {showVoice ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sesle randevu ekle"
            accessibilityHint="Mikrofona dokun; açılan pencerede örnekleri görüp randevuyu söyle"
            onPress={() => setVoiceOpen(true)}
            style={({ pressed }) => [s.barBtn, s.barBtnVoice, pressed && { opacity: 0.85 }]}
          >
            <Ionicons name="mic" size={16} color={colors.brand2} />
            <Text style={[s.barBtnText, { color: colors.brand2 }]}>Sesle</Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Boş saatlere bak"
          onPress={() => setSlotsOpen(true)}
          style={({ pressed }) => [s.barBtn, s.barBtnVoice, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="time-outline" size={16} color={colors.brand2} />
          <Text style={[s.barBtnText, { color: colors.brand2 }]}>Boş saat</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ekle: randevu, mola, mesaiyi bitir"
          onPress={() => setAddOpen(true)}
          style={({ pressed }) => [s.barBtn, { backgroundColor: colors.brand2 }, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="add" size={18} color={colors.onBrand} />
          <Text style={[s.barBtnText, { color: colors.onBrand }]}>Ekle</Text>
        </Pressable>
        </View>
      </View>

      {/* 7b) Hatırlatma penceresi */}
      <ReminderSheet
        items={data.todayAppointments}
        bildirimler={bell.items}
        now={now}
        blocked={blocked}
        onSent={() => { void silentReload(); void bellReload(); }}
      />

      <FreeSlotsSheet
        visible={slotsOpen}
        initialStaffId={staffFilter}
        onClose={() => setSlotsOpen(false)}
        onPick={(p) => {
          setSlotsOpen(false);
          nav.navigate('ManualAppointment', { date: p.date, time: p.time, staffId: p.staffId ?? undefined });
        }}
      />

      {/* 8) Sesle randevu: mikrofon bir pencere açar; dinleme pencerenin içinde başlar */}
      <VoiceSheet
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onResult={(text) => nav.navigate('ManualAppointment', { voiceText: text })}
      />

      {/* 9) Ekle alt penceresi (vitrin-13) */}
      <Sheet visible={addOpen} title="Hızlı ekle" onClose={() => setAddOpen(false)}>
        <Button
          label="Randevu ekle"
          icon="add"
          variant="primary"
          onPress={() => {
            setAddOpen(false);
            nav.navigate('ManualAppointment');
          }}
        />
        <Button
          label="Mola ekle"
          icon="cafe-outline"
          variant="secondary"
          onPress={() => {
            setAddOpen(false);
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

const useStyles = makeStyles((colors, { typography }) => ({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, paddingBottom: spacing.md },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statCard: {
    flex: 1,
    minHeight: 104,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.xs,
    justifyContent: 'space-between',
  },
  cardLabel: { ...typography.eyebrow },
  cardValue: { ...typography.valueLg },
  cardFoot: { ...typography.caption },
  progressTrack: { height: 4, borderRadius: 999, backgroundColor: colors.soft, marginTop: spacing.xs, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  pendingLink: { minHeight: 44, justifyContent: 'center' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg, minHeight: 28, gap: spacing.sm },
  sectionLabel: { ...typography.eyebrow },
  sectionMeta: { ...typography.caption, flexShrink: 1, textAlign: 'right' },
  gapRow: { minHeight: 44, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, borderRadius: radius.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, marginVertical: spacing.xs, marginLeft: 48 + spacing.md, justifyContent: 'center' },
  gapText: { ...typography.caption },
  row: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.sm, minHeight: 44 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  time: { width: 48, ...typography.valueSm },
  stripe: { width: 3, borderRadius: 2 },
  priceWrap: { justifyContent: 'flex-start', alignItems: 'flex-end' },
  price: { ...typography.subtitle, textAlign: 'right', fontVariant: ['tabular-nums' as const] },
  nowRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.xs },
  nowText: { width: 48, ...typography.eyebrow },
  nowDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 2 },
  nowLine: { flex: 1, height: 1.5 },
  actionBar: { alignItems: 'center', paddingVertical: spacing.sm },
  actionPill: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  barBtn: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  barBtnVoice: { backgroundColor: colors.soft },
  barBtnText: { fontSize: 15, fontWeight: '700' },
  flowCard: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, overflow: 'hidden' },
}));
