import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AppointmentActionSheets } from '../../components/AppointmentActionSheets';
import { AppointmentCard } from '../../components/AppointmentCard';
import { BlockEditSheet } from '../../components/BlockEditSheet';
import { BlockTimeSheet } from '../../views/manual/BlockTimeScreen';
import { Button, Empty, ErrorView, ListScreen, Loading, Sheet, SectionTitle } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { useBadge } from '../../context/BadgeContext';
import { dayLong, dayNumber, dayShort, hm, relativeDay, todayIso, blockLabel } from '../../core/format';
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
      const saat = `${hm(block.startTime)} – ${hm(block.endTime)}`;
      const label = blockLabel(block.reason);
      const meta = [saat, isOwner ? block.staffName : null].filter(Boolean).join(' · ');
      return (
        <Pressable
          key={`b${block.id}`}
          accessibilityRole="button"
          accessibilityLabel={`${saat}, ${label}, düzenle`}
          onPress={() => setEditing(block)}
          style={({ pressed }) => [s.blockRow, pressed && { backgroundColor: colors.neutralSoft }]}
        >
          <Text style={[typography.valueSm, { color: colors.muted, width: 46 }]}>{hm(block.startTime)}</Text>
          <View style={s.blockStripe} />
          <View style={s.blockContent}>
            <View style={s.blockTopRow}>
              <Ionicons name="cafe-outline" size={14} color={colors.muted} />
              <Text style={[typography.body, { color: colors.muted }]}>{label}</Text>
            </View>
            {meta ? <Text style={typography.caption}>{meta}</Text> : null}
          </View>
          <Ionicons name="chevron-forward-outline" size={16} color={colors.placeholder} style={{ alignSelf: 'center' }} />
        </Pressable>
      );
    }
    return null;
  };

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
        <View style={s.navRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Önceki hafta" onPress={() => cal.shiftWeek(-1)} style={s.weekBtn}>
            <Ionicons name="chevron-back-outline" size={22} color={colors.ink} />
          </Pressable>
          <Text style={s.screenTitle} numberOfLines={1} adjustsFontSizeToFit>{dayLong(cal.date)}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Sonraki hafta" onPress={() => cal.shiftWeek(1)} style={s.weekBtn}>
            <Ionicons name="chevron-forward-outline" size={22} color={colors.ink} />
          </Pressable>
        </View>
        <View style={s.dateRow}>
          <View />
          {cal.date !== todayIso() ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Bugüne dön" onPress={cal.goToday} style={s.todayBtn}>
              <Text style={s.todayBtnText}>Bugün</Text>
            </Pressable>
          ) : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
          {cal.strip.map((d) => {
            const on = d === cal.date;
            const isClosed = false;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                key={d}
                onPress={() => cal.setDate(d)}
                style={[s.day, on && s.dayOn, isClosed && s.dayClosed]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={[s.dayName, on && { color: colors.onBrand }, isClosed && { color: colors.danger }]}>{dayShort(d)}</Text>
                <Text style={[s.dayNum, on && { color: colors.onBrand }, isClosed && { color: colors.danger }]}>{dayNumber(d)}</Text>
                {d === todayIso() ? <View style={[s.dot, on && { backgroundColor: colors.onBrand }]} /> : <View style={s.dotEmpty} />}
                {isClosed && <Text style={s.closedBadge}>Kapalı</Text>}
              </Pressable>
            );
          })}
        </ScrollView>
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
            <Text style={s.staffSelectorChange}>Değiştir ▾</Text>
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
              dateKey={cal.date}
              onPressAppointment={act.select}
              onPressBlock={setEditing}
              onPressGap={(start) => nav.navigate('ManualAppointment', { date: cal.date, time: start.slice(0, 5), staffId: cal.staffId ?? undefined })}
              refreshing={cal.refreshing}
              onRefresh={cal.refresh}
              header={
                <View style={s.gridHeader}>
                  <SectionTitle title={relativeDay(cal.date)} />
                </View>
              }
              footer={
                <View style={{ flexDirection: 'row', gap: spacing.sm, paddingBottom: spacing.lg }}>
                  <Button label="Randevu ekle" icon="add-outline" small onPress={() => nav.navigate('ManualAppointment', { date: cal.date })} style={{ flex: 1 }} />
                  <Button label="Mola ekle" icon="cafe-outline" variant="secondary" small onPress={() => setBlockOpen(true)} style={{ flex: 1 }} />
                </View>
              }
            />
          ) : (
            <ScrollView style={s.emptyScroll} contentContainerStyle={s.emptyContent}>
              <View style={s.gridHeader}>
                <SectionTitle title={relativeDay(cal.date)} />
              </View>
              <Empty title="Bu gün boş" text="Müşteri gelirse elle ekleyebilir ya da mola ekleyebilirsin." />
              <View style={{ flexDirection: 'row', gap: spacing.sm, paddingBottom: spacing.lg }}>
                <Button label="Randevu ekle" icon="add-outline" small onPress={() => nav.navigate('ManualAppointment', { date: cal.date })} style={{ flex: 1 }} />
                <Button label="Mola ekle" icon="cafe-outline" variant="secondary" small onPress={() => setBlockOpen(true)} style={{ flex: 1 }} />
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
                <Button label="Randevu ekle" icon="add-outline" small onPress={() => nav.navigate('ManualAppointment', { date: cal.date })} style={{ flex: 1 }} />
                <Button label="Mola ekle" icon="cafe-outline" variant="secondary" small onPress={() => setBlockOpen(true)} style={{ flex: 1 }} />
              </View>
            }
          >
            <View style={s.listHeader}>
              <SectionTitle title={relativeDay(cal.date)} />
              <Text style={typography.caption}>{dayLong(cal.date)}</Text>
            </View>
            {cal.items.length > 0 && <SectionTitle title="Günün akışı" />}
            {cal.items.length === 0 ? (
              <Empty title="Bu gün boş" text="Müşteri gelirse elle ekleyebilir ya da mola ekleyebilirsin." />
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

      <Sheet
        visible={sheetOpen}
        title="Kimin takvimi?"
        onClose={() => setSheetOpen(false)}
      >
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
          {cal.staffId === session?.staffId && <Ionicons name="checkmark-outline" size={20} color={colors.brand2} />}
        </Pressable>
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
            {cal.staffId === st.id && <Ionicons name="checkmark-outline" size={20} color={colors.brand2} />}
          </Pressable>
        ))}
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
          {cal.staffId === null && <Ionicons name="checkmark-outline" size={20} color={colors.brand2} />}
        </Pressable>
      </Sheet>
    </View>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  stripWrap: { backgroundColor: colors.cream, borderBottomWidth: 1, borderBottomColor: colors.border },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xs },
  weekBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  screenTitle: { ...typography.display, textAlign: 'center', flex: 1 },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  datePill: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  datePillText: { ...typography.caption, color: colors.ink },
  todayBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  todayBtnText: { ...typography.link, color: colors.brand2 },
  strip: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: spacing.xs },
  day: { width: 48, paddingVertical: spacing.md, borderRadius: radius.xl, gap: 2, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.brand2, shadowColor: colors.brand2, shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  dayClosed: { backgroundColor: colors.dangerSoft },
  dayName: { ...typography.eyebrow, color: colors.muted },
  dayNum: { ...typography.subtitle, color: colors.ink },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.brand2, marginTop: 2 },
  dotEmpty: { height: 5 },
  closedBadge: { ...typography.eyebrow, color: colors.danger, marginTop: 2 },
  staffSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 44,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  staffSelectorAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.brand2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  staffSelectorInitials: { ...typography.eyebrow, color: colors.onBrand },
  staffSelectorName: { ...typography.subtitle, color: colors.ink, flex: 1 },
  staffSelectorChange: { ...typography.caption, color: colors.muted },
  gridHeader: { paddingTop: spacing.md, gap: 2 },
  emptyScroll: { flex: 1 },
  emptyContent: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxxl },
  listHeader: { paddingTop: spacing.md, gap: 2 },
  blockRow: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, minHeight: 52 },
  blockStripe: { width: 3, borderRadius: 2, backgroundColor: colors.border },
  blockContent: { flex: 1, gap: spacing.xs },
  blockTopRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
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
    backgroundColor: colors.brand2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetRowInitials: { ...typography.caption, color: colors.onBrand },
  sheetRowName: { ...typography.subtitle, color: colors.ink, flex: 1 },
}));
