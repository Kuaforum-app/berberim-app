import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { Text, View } from 'react-native';

import { ApprovalSheets } from '../../components/ApprovalSheets';
import { Gradient } from '../../components/Gradient';
import { AppointmentCard } from '../../components/AppointmentCard';
import { MenuButton } from '../../components/MenuDrawer';
import { SetupCard } from '../../components/SetupCard';
import { Avatar, Button, Card, Empty, ErrorView, ListScreen, Loading, SectionTitle } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { dayLong, money, todayIso } from '../../core/format';
import { fonts, radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { useApprovalFlow } from '../../viewmodels/useApprovalFlow';
import { useToday } from '../../viewmodels/useToday';

export function TodayScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const { session, isOwner } = useSession();
  const { data, loading, error, reload, refresh, refreshing, silentReload } = useToday();
  // Sekmeye her dönüşte güncel veriyi çek
  useFocusEffect(useCallback(() => void silentReload(), [silentReload]));
  const flow = useApprovalFlow();

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const hello = session?.fullName.split(' ')[0] ?? '';
  const trialDays = session?.trial && session.subscriptionEndsAt ? Math.max(0, Math.ceil((new Date(session.subscriptionEndsAt).getTime() - Date.now()) / 86400000)) : null;

  const active = data.todayAppointments.filter((a) => a.status === 'CONFIRMED');

  const renderAppointment = ({ item }: { item: typeof active[0] }) => (
    <AppointmentCard item={item} showStaff={isOwner} onApprove={() => flow.startApprove(item)} onReject={() => flow.startReject(item)} />
  );

  return (
    <ListScreen
      data={active}
      renderItem={renderAppointment}
      keyExtractor={(item) => String(item.id)}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={
        <>
          <Button label="Elle randevu ekle" icon="add" variant="secondary" onPress={() => nav.navigate('ManualAppointment')} />
          <ApprovalSheets flow={flow} />
        </>
      }
    >
      {/* Üst kısım: markanın mor → turuncu geçişi, selam ve günün iki ana sayısı */}
      <Gradient style={s.hero}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroDate}>{dayLong(todayIso())}</Text>
            <Text style={s.heroTitle}>Merhaba {hello} 👋</Text>
          </View>
          <MenuButton color={colors.white} />
        </View>
        <View style={s.stats}>
          <HeroStat label="Bugün" value={String(data.todayCount)} sub={`${data.remainingToday} kaldı`} />
          <HeroStat label="Beklenen kazanç" value={money(data.expectedTodayRevenue)} sub={`Kasa ${money(data.todayRevenue)}`} />
        </View>
      </Gradient>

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

      <View style={s.stats}>
        <Stat label="Bu hafta" value={money(data.weekRevenue)} sub={data.weekChangePercent == null ? `${data.weekCompletedCount} işlem` : `${data.weekChangePercent >= 0 ? '+' : ''}${Math.round(data.weekChangePercent)}% geçen haftaya göre`} />
        <Stat label="Doluluk" value={`%${Math.round(data.occupancyPercent)}`} sub={`${data.freeSlotsToday} boş yarım saat`} />
      </View>

      {data.nextAppointment ? (
        <>
          <SectionTitle title="Sıradaki" />
          <AppointmentCard
            item={data.nextAppointment}
            showDay
            showStaff={isOwner}
            onPress={data.nextAppointment.status === 'PENDING' ? undefined : () => nav.navigate('Calendar')}
            onApprove={() => flow.startApprove(data.nextAppointment!)}
            onReject={() => flow.startReject(data.nextAppointment!)}
          />
        </>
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

      {/* Sadece aktif (onaylı) randevular; bekleyenler İstekler'de, iptal/red/tamamlananlar Takvim'de */}
      <SectionTitle title="Bugünün randevuları" action={{ label: 'Takvim', onPress: () => nav.navigate('Calendar') }} />
      {active.length === 0 ? (
        <Empty
          title={data.todayAppointments.length === 0 ? 'Bugün için randevu yok' : 'Bugün kalan randevu yok'}
          text="Müşteri gelirse hemen elle ekleyebilirsin. İptal ve reddedilenler Takvim'de."
        />
      ) : null}
    </ListScreen>
  );
}

function HeroStat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <View style={s.heroStat}>
      <Text style={s.heroStatLabel}>{label.toLocaleUpperCase('tr-TR')}</Text>
      <Text style={s.heroStatValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {sub ? <Text style={s.heroStatSub}>{sub}</Text> : null}
    </View>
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

const useStyles = makeStyles((colors, { typography }) => ({
  banner: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: spacing.md, borderRadius: radius.md },
  stats: { flexDirection: 'row', gap: spacing.md },
  statValue: { fontSize: 22, fontFamily: fonts.display, color: colors.ink },
  hero: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.lg, overflow: 'hidden' },
  heroDate: { color: 'rgba(255,255,255,0.82)', fontSize: 13, fontWeight: '600' },
  heroTitle: { color: colors.white, fontSize: 28, fontFamily: fonts.display, letterSpacing: -0.5, marginTop: 2 },
  heroStat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: radius.md, padding: spacing.md, gap: 2 },
  heroStatLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  heroStatValue: { color: colors.white, fontSize: 26, fontFamily: fonts.display },
  heroStatSub: { color: colors.accent, fontSize: 13 },
  pendingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pendingIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.warning, alignItems: 'center', justifyContent: 'center' },
  pendingCount: { color: colors.onBrand, fontWeight: '800', fontSize: 18 },
  staffRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
}));
