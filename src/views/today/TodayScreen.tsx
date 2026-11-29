import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { GestureResponderEvent } from 'react-native';

import { ApprovalSheets } from '../../components/ApprovalSheets';
import { Gradient } from '../../components/Gradient';
import { AppointmentCard } from '../../components/AppointmentCard';
import { MenuButton } from '../../components/MenuDrawer';
import { SetupCard } from '../../components/SetupCard';
import { Avatar, Button, Card, Empty, ErrorView, ListScreen, Loading, SectionTitle } from '../../components/ui';
import { BlockTimeSheet } from '../../views/manual/BlockTimeScreen';
import { useSession } from '../../context/SessionContext';
import { dayLong, money, relativeDay, todayIso } from '../../core/format';
import { fonts, gradients, radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { useApprovalFlow } from '../../viewmodels/useApprovalFlow';
import { useAppointmentActions } from '../../viewmodels/useAppointmentActions';
import { useToday } from '../../viewmodels/useToday';
import { useEarlyClose } from '../../viewmodels/useEarlyClose';
import type { Appointment } from '../../models/types';

export function TodayScreen() {
  const { colors, scheme, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const nav = useNavigation<any>();
  const { session, isOwner } = useSession();
  const { data, loading, error, reload, refresh, refreshing, silentReload } = useToday();
  const flow = useApprovalFlow();
  const act = useAppointmentActions();
  const early = useEarlyClose(() => void silentReload());

  const [blockOpen, setBlockOpen] = useState(false);

  useFocusEffect(useCallback(() => void silentReload(), [silentReload]));

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const trialDays = session?.trial && session.subscriptionEndsAt ? Math.max(0, Math.ceil((new Date(session.subscriptionEndsAt).getTime() - Date.now()) / 86400000)) : null;

  const active = data.todayAppointments.filter((a) => a.status === 'CONFIRMED');

  const renderAppointment = ({ item }: { item: typeof active[0] }) => (
    <AppointmentCard item={item} showStaff={isOwner} onApprove={() => flow.startApprove(item)} onReject={() => flow.startReject(item)} />
  );

  const next = data.nextAppointment;

  // Hook değil: erken dönüşlerden sonra hesaplanabilir
  const nextCard = (() => {
    if (next) {
      const diffMin = Math.round((new Date(next.startTime).getTime() - Date.now()) / 60000);
      let zaman: string;
      const apptDate = next.startTime.slice(0, 10);
      const today = todayIso();
      if (apptDate === today) {
        if (diffMin <= 0) zaman = 'şimdi';
        else if (diffMin < 60) zaman = `${diffMin} dk sonra`;
        else {
          const saat = Math.floor(diffMin / 60);
          const dk = diffMin % 60;
          zaman = dk === 0 ? `${saat} sa sonra` : `${saat} sa ${dk} dk sonra`;
        }
      } else {
        zaman = relativeDay(apptDate);
      }

      const isPending = next.status === 'PENDING';
      const isToday = apptDate === today;
      // Telefon yoksa birincil "Geldi"; "Geldi" yalnız bugünkü randevuda anlamlı
      const primaryLabel = isPending ? 'Onayla' : next.customerPhone ? 'Ara' : isToday ? 'Geldi' : undefined;
      const secondaryLabel = isPending ? 'Reddet' : next.customerPhone && isToday ? 'Geldi' : undefined;

      const handlePrimary = () => {
        if (act.busy) return;
        if (isPending) flow.startApprove(next);
        else if (next.customerPhone) Linking.openURL(`tel:${next.customerPhone}`);
        else act.setStatus(next, 'COMPLETED').then(() => silentReload());
      };
      const handleSecondary = () => {
        if (act.busy) return;
        if (isPending) flow.startReject(next);
        else act.setStatus(next, 'COMPLETED').then(() => silentReload());
      };

      return (
        <NextCard
          data={next}
          zaman={zaman}
          isOwner={isOwner}
          isPending={isPending}
          primaryLabel={primaryLabel}
          secondaryLabel={secondaryLabel}
          onPrimary={handlePrimary}
          onSecondary={handleSecondary}
          onCardPress={!isPending ? () => nav.navigate('Calendar') : undefined}
          busy={act.busy}
          scheme={scheme}
        />
      );
    } else {
      return (
        <NextCard
          empty
          onPrimary={() => nav.navigate('ManualAppointment')}
          busy={act.busy}
          scheme={scheme}
        />
      );
    }
  })();

  const topSection = (
    <View style={[s.topContainer, { paddingTop: insets.top }, { backgroundColor: scheme === 'light' ? gradients.light.colors[0] : colors.surface }]}>
      {scheme === 'light' ? (
        <Gradient style={s.topGradient}>
          <View style={s.topContent}>{topContent()}</View>
        </Gradient>
      ) : (
        <View style={[s.topContainerDark, s.topContent]}>
          <View pointerEvents="none" style={s.purpleLight1} />
          <View pointerEvents="none" style={s.purpleLight2} />
          <View pointerEvents="none" style={s.purpleLight3} />
          {topContent()}
        </View>
      )}
    </View>
  );

  function topContent() {
    return (
      <>
        <View style={s.topHeader}>
          <View style={s.topLeft}>
            <Text style={[s.heroDate, { color: scheme === 'light' ? 'rgba(255,255,255,0.82)' : colors.ink }]}>{dayLong(todayIso())}</Text>
            <Text style={[s.businessName, { color: scheme === 'light' ? 'rgba(255,255,255,0.75)' : colors.muted }]}>{session?.businessName}</Text>
          </View>
          <MenuButton color={scheme === 'light' ? colors.white : colors.ink} />
        </View>
        {nextCard}
      </>
    );
  }

  const statsGrid = (
    <View style={s.statsGrid}>
      <View style={s.statCell}><Stat label="Bugün" value={String(data.todayCount)} sub={`${data.remainingToday} kaldı`} /></View>
      <View style={s.statCell}><Stat label="Beklenen" value={money(data.expectedTodayRevenue)} sub={`Kasa ${money(data.todayRevenue)}`} /></View>
      <View style={s.statCell}><Stat label="Bu hafta" value={money(data.weekRevenue)} sub={data.weekChangePercent == null ? `${data.weekCompletedCount} işlem` : `${data.weekChangePercent >= 0 ? '+' : ''}${Math.round(data.weekChangePercent)}% geçen haftaya göre`} /></View>
      <View style={s.statCell}><Stat label="Doluluk" value={`%${Math.round(data.occupancyPercent)}`} sub={`${data.freeSlotsToday} boş yarım saat`} /></View>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
    <ListScreen
      data={active}
      renderItem={renderAppointment}
      keyExtractor={(item) => String(item.id)}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={
        <>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button label="Elle randevu ekle" icon="add" variant="secondary" onPress={() => nav.navigate('ManualAppointment')} style={{ flex: 1 }} />
            <Button label="Saat blokla" icon="lock-closed-outline" variant="secondary" onPress={() => setBlockOpen(true)} style={{ flex: 1 }} />
          </View>
          {early.gorunur && (
            <Button label="Mesaiyi erken bitir" icon="moon-outline" variant="ghost" onPress={early.bitir} loading={early.busy} style={{ marginTop: spacing.sm }} />
          )}
          <ApprovalSheets flow={flow} />
        </>
      }
    >
      {topSection}
      {statsGrid}
      <SetupCard />

      {session && !session.subscriptionActive ? (
        <View style={[s.banner, { backgroundColor: colors.dangerSoft }]}>
          <Ionicons name="alert-circle" size={18} color={colors.danger} />
          <Text style={{ color: colors.danger, flex: 1 }}>Aboneliğin sona erdi; yeni randevu istekleri alınamıyor.</Text>
        </View>
      ) : trialDays !== null ? (
        <View style={[s.banner, { backgroundColor: colors.warningSoft }]}>
          <Ionicons name="time" size={18} color={colors.warning} />
          <Text style={{ color: colors.warning, flex: 1 }}>Deneme süresi: {trialDays} gün kaldı.</Text>
        </View>
      ) : null}

      {data.pendingCount > 0 ? (
        <Card onPress={() => nav.navigate('Requests')} style={{ backgroundColor: colors.warningSoft, borderColor: colors.warning }}>
          <View style={s.pendingRow}>
            <View style={s.pendingIcon}>
              <Text style={s.pendingCount}>{data.pendingCount}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={typography.subtitle}>Onay bekleyen istek</Text>
              <Text style={typography.caption}>Dokun, süreyi belirle ve onayla.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.warning} />
          </View>
        </Card>
      ) : null}

      {isOwner && data.staffSummaries && data.staffSummaries.length > 1 ? (
        <>
          <SectionTitle title="Ekip" />
          <Card style={{ gap: spacing.md }}>
            {data.staffSummaries.map((st) => (
              <View key={st.staffId} style={s.staffRow}>
                <Avatar name={st.fullName} url={st.avatarUrl} size={38} />
                <View style={{ flex: 1 }}>
                  <Text style={typography.subtitle}>{st.fullName}</Text>
                  <Text style={typography.caption}>
                    {st.todayCount} randevu · %{Math.round(st.occupancyPercent)} dolu
                  </Text>
                </View>
                <Text style={{ fontWeight: '800', color: colors.ink }}>{money(st.todayRevenue)}</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <SectionTitle title="Bugünün randevuları" action={{ label: 'Takvim', onPress: () => nav.navigate('Calendar') }} />
      {active.length === 0 ? (
        <Empty
          title={data.todayAppointments.length === 0 ? 'Bugün için randevu yok' : 'Bugün kalan randevu yok'}
          text="Müşteri gelirse hemen elle ekleyebilirsin. İptal ve reddedilenler Takvim'de."
        />
      ) : null}

      {blockOpen ? (
        <BlockTimeSheet
          visible
          date={todayIso()}
          onClose={() => setBlockOpen(false)}
          onDone={() => void silentReload()}
        />
      ) : null}
    </ListScreen>
      {/* Başlık gizli ve ekran kenardan kenara: kaydırınca içerik saat/pil çubuğunun altına girmesin. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: scheme === 'light' ? gradients.light.colors[0] : colors.surface }} />
    </View>
  );
}

interface NextCardProps {
  data?: Appointment;
  zaman?: string;
  isOwner?: boolean;
  isPending?: boolean;
  primaryLabel?: string;
  secondaryLabel?: string;
  onPrimary?: () => void;
  onSecondary?: () => void;
  onCardPress?: () => void;
  busy?: boolean;
  empty?: boolean;
  scheme: 'light' | 'dark';
}

function NextCard({
  data,
  zaman,
  isOwner,
  primaryLabel,
  secondaryLabel,
  onPrimary,
  onSecondary,
  onCardPress,
  busy,
  empty,
  scheme,
}: NextCardProps) {
  const { colors } = useTheme();
  const s = useStyles();

  const isDay = scheme === 'light';
  const cardBg = isDay ? 'rgba(255,255,255,0.16)' : colors.surface;
  const cardBorder = isDay ? 'rgba(255,255,255,0.35)' : colors.green;
  const textColor = isDay ? colors.white : colors.ink;
  const mutedColor = isDay ? 'rgba(255,255,255,0.8)' : colors.muted;
  const staffColor = isDay ? 'rgba(255,255,255,0.7)' : colors.muted;
  const primaryBg = isDay ? colors.white : colors.green;
  const primaryText = isDay ? colors.green : colors.onBrand;
  const secondaryBorder = isDay ? 'rgba(255,255,255,0.6)' : colors.border;
  const secondaryText = isDay ? colors.white : colors.ink;

  if (empty) {
    return (
      <Pressable style={[s.nextCard, { backgroundColor: cardBg, borderColor: cardBorder }]} onPress={onPrimary} accessibilityRole="button" accessibilityLabel="Elle randevu ekle">
        <Text style={[s.nextLabel, { color: mutedColor }]}>Sıradaki</Text>
        <Text style={[s.nextEmptyTitle, { color: textColor }]}>Sırada kimse yok</Text>
        <Text style={[s.nextEmptySub, { color: mutedColor }]}>Müşteri gelirse hemen elle ekle.</Text>
        <Pressable
          style={[s.btnPrimary, { backgroundColor: primaryBg, opacity: busy ? 0.6 : 1 }]}
          onPress={onPrimary}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="Elle randevu ekle"
        >
          <Text style={[s.btnText, { color: primaryText }]}>Elle randevu ekle</Text>
        </Pressable>
      </Pressable>
    );
  }

  if (!data) return null;

  const handleCardPress = (e: GestureResponderEvent) => {
    if (onCardPress) {
      e.stopPropagation();
      onCardPress();
    }
  };

  return (
    <Pressable
      style={[s.nextCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
      onPress={handleCardPress}
      accessibilityRole={onCardPress ? 'button' : 'none'}
      accessibilityLabel={onCardPress ? 'Randevu detayı' : undefined}
    >
      <Text style={[s.nextLabel, { color: mutedColor }]}>Sıradaki · {zaman}</Text>
      <Text style={[s.nextTime, { color: textColor }]}>{data.startTime.slice(11, 16)}</Text>
      <Text style={[s.nextCustomer, { color: textColor }]} numberOfLines={1}>
        {data.customerName} · {data.services.map((x) => x.name).join(' + ')}
      </Text>
      {isOwner && data.staffName && (
        <Text style={[s.nextStaff, { color: staffColor }]}>Personel: {data.staffName}</Text>
      )}
      <View style={s.btnRow}>
        {primaryLabel ? (
        <Pressable
          style={[s.btnPrimary, { backgroundColor: primaryBg, opacity: busy ? 0.6 : 1 }]}
          onPress={onPrimary}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={primaryLabel}
        >
          <Text style={[s.btnText, { color: primaryText }]}>{primaryLabel}</Text>
        </Pressable>
        ) : null}
        {secondaryLabel ? (
        <Pressable
          style={[s.btnSecondary, { borderColor: secondaryBorder, opacity: busy ? 0.6 : 1 }]}
          onPress={onSecondary}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={secondaryLabel}
        >
          <Text style={[s.btnText, { color: secondaryText }]}>{secondaryLabel}</Text>
        </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  const { typography } = useTheme();
  const s = useStyles();
  return (
    <Card style={{ flex: 1, padding: spacing.md, gap: 2 }}>
      <Text style={typography.eyebrow}>{label.toLocaleUpperCase('tr-TR')}</Text>
      <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {sub ? <Text style={typography.caption}>{sub}</Text> : null}
    </Card>
  );
}

const useStyles = makeStyles((colors) => ({
  banner: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: spacing.md, borderRadius: radius.md },
  statValue: { fontSize: 22, fontFamily: fonts.display, color: colors.ink },
  topContainer: {
    marginHorizontal: -spacing.lg,
    marginTop: -spacing.lg,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
  },
  topGradient: {
    padding: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  topContainerDark: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  topContent: {
    gap: spacing.lg,
  },
  purpleLight1: {
    position: 'absolute',
    top: -120,
    right: -100,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: colors.green,
    opacity: 0.08,
  },
  purpleLight2: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: colors.green,
    opacity: 0.10,
  },
  purpleLight3: {
    position: 'absolute',
    top: -40,
    right: -20,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.green,
    opacity: 0.14,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  topLeft: {
    flex: 1,
  },
  heroDate: {
    fontSize: 16,
    fontFamily: fonts.display,
  },
  businessName: {
    fontSize: 13,
    marginTop: 2,
  },
  nextCard: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: 4,
    borderWidth: 1,
  },
  nextLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  nextTime: {
    fontSize: 34,
    fontFamily: fonts.display,
    lineHeight: 38,
  },
  nextCustomer: {
    fontSize: 15,
  },
  nextStaff: {
    fontSize: 12,
  },
  nextEmptyTitle: {
    fontSize: 22,
    fontFamily: fonts.display,
    marginTop: 4,
  },
  nextEmptySub: {
    fontSize: 14,
    marginTop: 2,
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  btnPrimary: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondary: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  statCell: { flexBasis: '47%', flexGrow: 1 },
  pendingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pendingIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.warning, alignItems: 'center', justifyContent: 'center' },
  pendingCount: { color: colors.onBrand, fontWeight: '800', fontSize: 18 },
  staffRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
}));

