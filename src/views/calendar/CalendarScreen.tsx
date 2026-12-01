import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AppointmentActionSheets } from '../../components/AppointmentActionSheets';
import { AppointmentCard } from '../../components/AppointmentCard';
import { BlockEditSheet } from '../../components/BlockEditSheet';
import { BlockTimeSheet } from '../../views/manual/BlockTimeScreen';
import { Button, Empty, ErrorView, ListScreen, Loading, Sheet } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { useBadge } from '../../context/BadgeContext';
import { dayLong, dayNumber, dayShort, hm, relativeDay, todayIso } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { useAppointmentActions } from '../../viewmodels/useAppointmentActions';
import { useCalendar } from '../../viewmodels/useCalendar';
import { useStaffList } from '../../viewmodels/useStaffList';
import { DayGrid } from './DayGrid';
import type { TimeBlock } from '../../models/types';

export function CalendarScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const { isOwner, session } = useSession();
  const { bump } = useBadge();
  const route = useRoute<any>();
  const cal = useCalendar(route.params?.date);
  const calReload = cal.silentReload;
  useFocusEffect(useCallback(() => void calReload(), [calReload]));
  const act = useAppointmentActions();
  // Hatırlatma bildiriminden gelindiyse randevu penceresini bir kez aç.
  const openId: number | undefined = route.params?.appointmentId;
  const actSelect = act.select;
  useEffect(() => {
    if (!openId) return;
    const found = cal.data?.appointments.find((x) => x.id === openId);
    if (found) {
      actSelect(found);
      nav.setParams({ appointmentId: undefined });
    }
  }, [openId, cal.data, actSelect, nav]);
  const staff = useStaffList();

  const [editing, setEditing] = useState<TimeBlock | null>(null);
  const [blockOpen, setBlockOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const calFullReload = cal.reload;
  const onBlockChanged = useCallback(() => {
    void calFullReload();
    bump();
  }, [calFullReload, bump]);

  const renderItem = ({ item }: { item: typeof cal.items[0] }) => {
    if (item.kind === 'appointment' && item.appointment) {
      return (
        <AppointmentCard key={`a${item.appointment.id}`} item={item.appointment} showStaff={isOwner} onPress={() => act.select(item.appointment!)} />
      );
    }
    if (item.block) {
      const block = item.block;
      const label = `${hm(block.startTime)} – ${hm(block.endTime)} kapalı`;
      const meta = [block.reason, isOwner ? block.staffName : null].filter(Boolean).join(' · ');
      return (
        <Pressable
          key={`b${block.id}`}
          accessibilityRole="button"
          accessibilityLabel={`${label}, düzenle`}
          onPress={() => setEditing(block)}
          style={({ pressed }) => [s.blockRow, pressed && { backgroundColor: colors.neutralSoft }]}
        >
          <Text style={s.blockTime}>{hm(block.startTime)}</Text>
          <View style={s.blockStripe} />
          <View style={s.blockContent}>
            <View style={s.blockTopRow}>
              <Ionicons name="lock-closed" size={14} color={colors.muted} />
              <Text style={[typography.body, { fontWeight: '700', color: colors.muted }]}>{label}</Text>
            </View>
            {meta ? <Text style={typography.caption}>{meta}</Text> : null}
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.placeholder} style={{ alignSelf: 'center' }} />
        </Pressable>
      );
    }
    return null;
  };

  // Seçili personel etiketi
  const selectedStaff = staff.find((st) => st.id === cal.staffId);
  let selectedLabel: string;
  if (cal.staffId === null) {
    selectedLabel = 'Herkes';
  } else if (cal.staffId === session?.staffId) {
    selectedLabel = session?.fullName ?? 'Herkes';
  } else {
    selectedLabel = selectedStaff?.fullName ?? 'Herkes';
  }

  const handleStaffSelect = (id: number | null) => {
    cal.setStaffId(id);
    setSheetOpen(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={s.stripWrap}>
        <View style={s.weekNav}>
          <Pressable accessibilityRole="button" accessibilityLabel="Önceki hafta" onPress={() => cal.shiftWeek(-1)} style={s.weekBtn}>
            <Ionicons name="chevron-back" size={18} color={colors.ink} />
          </Pressable>
          <Text style={s.weekLabel}>{dayLong(cal.date)}</Text>
          {cal.date !== todayIso() ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Bugüne dön" onPress={cal.goToday} style={s.todayBtn}>
              <Text style={s.todayBtnText}>Bugün</Text>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Sonraki hafta" onPress={() => cal.shiftWeek(1)} style={s.weekBtn}>
            <Ionicons name="chevron-forward" size={18} color={colors.ink} />
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
          {cal.strip.map((d) => {
            const on = d === cal.date;
            return (
              <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} key={d} onPress={() => cal.setDate(d)} style={[s.day, on && s.dayOn]}>
                <Text style={[s.dayName, on && { color: colors.onBrand }]}>{dayShort(d)}</Text>
                <Text style={[s.dayNum, on && { color: colors.onBrand }]}>{dayNumber(d)}</Text>
                {d === todayIso() ? <View style={[s.dot, on && { backgroundColor: colors.onBrand }]} /> : <View style={s.dotEmpty} />}
              </Pressable>
            );
          })}
        </ScrollView>
        {/* Sahip için personel seçici (tek satır, sheet açar) */}
        {isOwner && staff.length > 1 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Kimin takvimi: ${selectedLabel}, değiştir`}
            onPress={() => setSheetOpen(true)}
            style={s.staffSelector}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <View style={s.staffSelectorAvatar}>
              {selectedStaff ? (
                <Text style={s.staffSelectorInitials}>{selectedStaff.fullName.split(' ').map((p) => p[0]).join('').toLocaleUpperCase('tr-TR').slice(0, 2)}</Text>
              ) : (
                <Ionicons name="people-outline" size={18} color={colors.onBrand} />
              )}
            </View>
            <Text style={s.staffSelectorName}>{selectedLabel}</Text>
            <Ionicons name="chevron-down" size={16} color={colors.muted} />
          </Pressable>
        )}
      </View>

      {cal.loading && !cal.data ? (
        <Loading />
      ) : cal.error && !cal.data ? (
        <ErrorView message={cal.error} onRetry={cal.reload} />
      ) : (
        cal.grid ? (
          cal.layout ? (
            <DayGrid
              layout={cal.layout}
              nowMinutes={cal.nowMinutes}
              onPressAppointment={act.select}
              onPressBlock={setEditing}
              onPressGap={(start) => nav.navigate('ManualAppointment', { date: cal.date, time: start.slice(0, 5), staffId: cal.staffId ?? undefined })}
              refreshing={cal.refreshing}
              onRefresh={cal.refresh}
              header={
                <View style={s.gridHeader}>
                  <Text style={s.title}>{relativeDay(cal.date)}</Text>
                  {relativeDay(cal.date) !== dayLong(cal.date) ? <Text style={typography.caption}>{dayLong(cal.date)}</Text> : null}
                </View>
              }
              footer={
                <View style={{ flexDirection: 'row', gap: spacing.sm, paddingBottom: spacing.lg }}>
                  <Button label="Randevu ekle" icon="add" small onPress={() => nav.navigate('ManualAppointment', { date: cal.date })} style={{ flex: 1 }} />
                  <Button label="Saat blokla" icon="lock-closed-outline" variant="secondary" small onPress={() => setBlockOpen(true)} style={{ flex: 1 }} />
                </View>
              }
              dateKey={cal.date}
            />
          ) : (
            <ScrollView style={s.emptyScroll} contentContainerStyle={s.emptyContent}>
              <View style={s.gridHeader}>
                <Text style={s.title}>{relativeDay(cal.date)}</Text>
                {relativeDay(cal.date) !== dayLong(cal.date) ? <Text style={typography.caption}>{dayLong(cal.date)}</Text> : null}
              </View>
              <Empty title="Bu gün boş" text="Müşteri gelirse elle ekleyebilir ya da saatleri bloklayabilirsin." />
              <View style={{ flexDirection: 'row', gap: spacing.sm, paddingBottom: spacing.lg }}>
                <Button label="Randevu ekle" icon="add" small onPress={() => nav.navigate('ManualAppointment', { date: cal.date })} style={{ flex: 1 }} />
                <Button label="Saat blokla" icon="lock-closed-outline" variant="secondary" small onPress={() => setBlockOpen(true)} style={{ flex: 1 }} />
              </View>
            </ScrollView>
          )
        ) : (
          <ListScreen
            data={cal.items}
            renderItem={renderItem}
            keyExtractor={(item) => (item.kind === 'appointment' ? `a${item.appointment!.id}` : `b${item.block!.id}`)}
            refreshing={cal.refreshing}
            onRefresh={cal.refresh}
            footer={
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Button label="Randevu ekle" icon="add" small onPress={() => nav.navigate('ManualAppointment', { date: cal.date })} style={{ flex: 1 }} />
                <Button label="Saat blokla" icon="lock-closed-outline" variant="secondary" small onPress={() => setBlockOpen(true)} style={{ flex: 1 }} />
              </View>
            }
          >
            <Text style={s.title}>{relativeDay(cal.date)}</Text>
            <Text style={[typography.caption, { marginTop: -8 }]}>{dayLong(cal.date)}</Text>
            {cal.items.length > 0 && <Text style={s.section}>GÜNÜN AKIŞI</Text>}
            {cal.items.length === 0 ? (
              <Empty title="Bu gün boş" text="Müşteri gelirse elle ekleyebilir ya da saatleri bloklayabilirsin." />
            ) : null}
          </ListScreen>
        )
      )}

      <AppointmentActionSheets act={act} />

      <BlockEditSheet block={editing} onClose={() => setEditing(null)} onChanged={onBlockChanged} />

      {blockOpen ? (
        <BlockTimeSheet
          visible
          date={cal.date}
          onClose={() => setBlockOpen(false)}
          onDone={onBlockChanged}
        />
      ) : null}

      {/* Personel seçici Sheet */}
      <Sheet
        visible={sheetOpen}
        title="Kimin takvimi?"
        onClose={() => setSheetOpen(false)}
      >
        {/* Kendi kaydı */}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: cal.staffId === session?.staffId }}
          onPress={() => handleStaffSelect(session?.staffId ?? null)}
          style={({ pressed }) => [s.sheetRow, pressed && { backgroundColor: colors.soft }]}
        >
          <View style={s.sheetRowAvatar}>
            <Text style={s.sheetRowInitials}>{session?.fullName.split(' ').map((p) => p[0]).join('').toLocaleUpperCase('tr-TR').slice(0, 2)}</Text>
          </View>
          <Text style={s.sheetRowName}>{`${session?.fullName} (sen)`}</Text>
          {cal.staffId === session?.staffId && <Ionicons name="checkmark" size={20} color={colors.green} />}
        </Pressable>
        {/* Diğer personeller */}
        {staff.filter((st) => st.id !== session?.staffId).map((st) => (
          <Pressable
            key={st.id}
            accessibilityRole="button"
            accessibilityState={{ selected: cal.staffId === st.id }}
            onPress={() => handleStaffSelect(st.id)}
            style={({ pressed }) => [s.sheetRow, pressed && { backgroundColor: colors.soft }]}
          >
            <View style={s.sheetRowAvatar}>
              <Text style={s.sheetRowInitials}>{st.fullName.split(' ').map((p) => p[0]).join('').toLocaleUpperCase('tr-TR').slice(0, 2)}</Text>
            </View>
            <Text style={s.sheetRowName}>{st.fullName}</Text>
            {cal.staffId === st.id && <Ionicons name="checkmark" size={20} color={colors.green} />}
          </Pressable>
        ))}
        {/* Herkes (liste) */}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: cal.staffId === null }}
          onPress={() => handleStaffSelect(null)}
          style={({ pressed }) => [s.sheetRow, pressed && { backgroundColor: colors.soft }]}
        >
          <View style={s.sheetRowAvatar}>
            <Ionicons name="people-outline" size={20} color={colors.muted} />
          </View>
          <Text style={s.sheetRowName}>Herkes (liste)</Text>
          {cal.staffId === null && <Ionicons name="checkmark" size={20} color={colors.green} />}
        </Pressable>
      </Sheet>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  stripWrap: { backgroundColor: colors.cream, borderBottomWidth: 1, borderBottomColor: colors.border },
  weekNav: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, paddingTop: spacing.sm, gap: spacing.xs },
  weekBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  weekLabel: { fontSize: 14, fontWeight: '700', color: colors.ink, flex: 1, textAlign: 'center' },
  todayBtn: { minHeight: 44, paddingHorizontal: spacing.sm, justifyContent: 'center' },
  todayBtnText: { fontSize: 13, fontWeight: '700', color: colors.green },
  strip: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: 2 },
  day: { width: 46, paddingVertical: 6, borderRadius: radius.md, gap: 3, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.green },
  dayName: { fontSize: 11, fontWeight: '600', color: colors.muted },
  dayNum: { fontSize: 15, fontWeight: '700', color: colors.ink },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.green },
  dotEmpty: { height: 5 },
  title: { fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  section: { fontSize: 11, fontWeight: '700', letterSpacing: 1, color: colors.muted, marginTop: spacing.sm },
  blockRow: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.sm + 2, borderBottomWidth: 1, borderBottomColor: colors.border, minHeight: 52 },
  blockTime: { width: 46, fontSize: 13, fontWeight: '800', color: colors.muted },
  blockStripe: { width: 3, borderRadius: 2, backgroundColor: colors.border },
  blockContent: { flex: 1, gap: 2 },
  blockTopRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  staffSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 44,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  staffSelectorAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  staffSelectorInitials: { color: colors.onBrand, fontWeight: '800', fontSize: 11 },
  staffSelectorName: { fontSize: 14, fontWeight: '700', color: colors.ink, flex: 1 },
  gridHeader: { paddingTop: spacing.md, gap: 2 },
  emptyScroll: { flex: 1 },
  emptyContent: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxxl },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: 48,
  },
  sheetRowAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetRowInitials: { color: colors.onBrand, fontWeight: '800', fontSize: 13 },
  sheetRowName: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.ink },
}));
