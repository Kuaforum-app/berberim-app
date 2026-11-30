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
import { addDays, hm, money, todayIso } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import type { Appointment } from '../../models/types';
import { BlockTimeSheet } from '../../views/manual/BlockTimeScreen';
import { useAppointmentActions } from '../../viewmodels/useAppointmentActions';
import { useApprovalFlow } from '../../viewmodels/useApprovalFlow';
import { useBusinessLink } from '../../viewmodels/useBusinessLink';
import { useEarlyClose } from '../../viewmodels/useEarlyClose';
import { useProfileHint } from '../../viewmodels/useProfileHint';
import { useToday } from '../../viewmodels/useToday';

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

  const hintReload = hint.silentReload;
  useFocusEffect(
    useCallback(() => {
      void silentReload();
      void hintReload();
    }, [silentReload, hintReload]),
  );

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
  const nextId = items.find((a) => a.status === 'CONFIRMED' && new Date(a.endTime).getTime() > now)?.id;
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

        {/* Günün özeti: doluluk halkası ve 4 rakam */}
        <View style={s.summary}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
            <Ring percent={data.occupancyPercent} />
            <View style={s.tiles}>
              <Tile value={String(data.todayCount)} label="randevu" color={colors.green} />
              <Tile value={money(data.expectedTodayRevenue)} label="beklenen" color={colors.green} />
              <Tile value={money(data.todayRevenue)} label="bugün kazanılan" color={colors.ink} />
              {closedNote ? (
                <Tile value={closedNote.charAt(0).toLocaleUpperCase('tr') + closedNote.slice(1)} label={closedNote.startsWith('yarın') ? dayLongName(addDays(today, 1)) : 'kapalı gün'} color={colors.muted} small />
              ) : (
                <Tile value={String(data.freeSlotsToday)} label="boş yer" color={colors.ink} />
              )}
            </View>
          </View>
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
              {!closedNote?.startsWith('bugün') && link.url ? (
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

const TEAL = '#1F9E92';

function dayLongName(iso: string): string {
  const w = new Date(`${iso}T12:00:00`).toLocaleDateString('tr-TR', { weekday: 'long' });
  return w.charAt(0).toLocaleUpperCase('tr') + w.slice(1);
}

/** Özet kartındaki tek rakam. */
function Tile({ value, label, color, small }: { value: string; label: string; color: string; small?: boolean }) {
  const s = useStyles();
  return (
    <View style={s.tile}>
      <Text style={[s.tileValue, { color }, small && { fontSize: 15, paddingTop: 4 }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={s.tileLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Doluluk halkası: çember üstünde 40 çentik, dolu kısım turkuaz (ek kütüphane gerektirmez). */
function Ring({ percent, size = 88 }: { percent: number; size?: number }) {
  const { colors } = useTheme();
  const n = 40;
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  const filled = p > 0 ? Math.max(1, Math.round((p / 100) * n)) : 0;
  return (
    <View style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel={`Gün yüzde ${p} dolu`}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ position: 'absolute', top: 0, left: 0, width: size, height: size, alignItems: 'center', transform: [{ rotate: `${(i * 360) / n}deg` }] }}>
          <View style={{ width: 4, height: 11, borderRadius: 2, backgroundColor: i < filled ? TEAL : colors.soft }} />
        </View>
      ))}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.ink }}>%{p}</Text>
        <Text style={{ fontSize: 10, fontWeight: '600', color: colors.muted }}>dolu</Text>
      </View>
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
  const stripe = pending ? colors.brand2 : next ? '#1F9E92' : colors.green;
  const service = a.services.map((x) => x.name).join(' + ');
  const meta = done
    ? a.status === 'NO_SHOW'
      ? 'Gelmedi'
      : 'Bitti'
    : [`${hm(a.startTime)}–${hm(a.endTime)}`, showStaff ? a.staffName : null, a.customerRemindedAt ? 'hatırlatıldı ✓' : null].filter(Boolean).join(' · ');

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
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  bizName: { fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  summary: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    gap: spacing.lg,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0E1E33',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  tiles: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  tile: { width: '50%', gap: 1, paddingRight: spacing.sm },
  tileValue: { fontSize: 20, fontWeight: '800' },
  tileLabel: { fontSize: 11, color: colors.muted },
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
