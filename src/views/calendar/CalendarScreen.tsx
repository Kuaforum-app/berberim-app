import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AppointmentActionSheets } from '../../components/AppointmentActionSheets';
import { AppointmentCard } from '../../components/AppointmentCard';
import { BlockEditSheet } from '../../components/BlockEditSheet';
import { BlockTimeSheet } from '../../views/manual/BlockTimeScreen';
import { Button, Card, Chip, Empty, ErrorView, ListScreen, Loading } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { useBadge } from '../../context/BadgeContext';
import { dayLong, dayNumber, dayShort, hm, relativeDay, todayIso } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { useAppointmentActions } from '../../viewmodels/useAppointmentActions';
import { useCalendar } from '../../viewmodels/useCalendar';
import { useStaffList } from '../../viewmodels/useStaffList';
import type { TimeBlock } from '../../models/types';

export function CalendarScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const { isOwner } = useSession();
  const { bump } = useBadge();
  const route = useRoute<any>();
  const cal = useCalendar(route.params?.date);
  const calReload = cal.silentReload;
  useFocusEffect(useCallback(() => void calReload(), [calReload]));
  const act = useAppointmentActions();
  const staff = useStaffList();

  const [editing, setEditing] = useState<TimeBlock | null>(null);
  const [blockOpen, setBlockOpen] = useState(false);
  const onBlockChanged = useCallback(() => {
    void cal.reload();
    bump();
  }, [cal.reload, bump]);

  const renderItem = ({ item }: { item: typeof cal.items[0] }) => {
    if (item.kind === 'appointment' && item.appointment) {
      return (
        <AppointmentCard key={`a${item.appointment.id}`} item={item.appointment} showStaff={isOwner} onPress={() => act.select(item.appointment!)} />
      );
    }
    if (item.block) {
      const block = item.block;
      return (
        <Card
          key={`b${block.id}`}
          onPress={() => setEditing(block)}
          style={{ backgroundColor: colors.neutralSoft, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
        >
          <Ionicons name="lock-closed" size={18} color={colors.muted} />
          <View style={{ flex: 1 }}>
            <Text style={typography.subtitle}>
              {hm(block.startTime)} – {hm(block.endTime)} kapalı
            </Text>
            <Text style={typography.caption}>{[block.reason, isOwner ? block.staffName : null].filter(Boolean).join(' · ')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Card>
      );
    }
    return null;
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={s.stripWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
          {cal.strip.map((d) => {
            const on = d === cal.date;
            return (
              <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} key={d} onPress={() => cal.setDate(d)} style={[s.day, on && s.dayOn]}>
                <Text style={[s.dayName, on && { color: colors.onBrand }]}>{dayShort(d)}</Text>
                <Text style={[s.dayNum, on && { color: colors.onBrand }]}>{dayNumber(d)}</Text>
                {d === todayIso() ? <View style={[s.dot, on && { backgroundColor: colors.onBrand }]} /> : <View style={{ height: 6 }} />}
              </Pressable>
            );
          })}
        </ScrollView>
        {isOwner && staff.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 8, paddingBottom: spacing.md }}>
            <Chip label="Herkes" selected={cal.staffId === null} onPress={() => cal.setStaffId(null)} />
            {staff.map((st) => (
              <Chip key={st.id} label={st.fullName} selected={cal.staffId === st.id} onPress={() => cal.setStaffId(st.id)} />
            ))}
          </ScrollView>
        ) : null}
      </View>

      {cal.loading && !cal.data ? (
        <Loading />
      ) : cal.error && !cal.data ? (
        <ErrorView message={cal.error} onRetry={cal.reload} />
      ) : (
        <ListScreen
          data={cal.items}
          renderItem={renderItem}
          keyExtractor={(item) => (item.kind === 'appointment' ? `a${item.appointment!.id}` : `b${item.block!.id}`)}
          refreshing={cal.refreshing}
          onRefresh={cal.refresh}
          footer={
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button label="Randevu ekle" icon="add" onPress={() => nav.navigate('ManualAppointment', { date: cal.date })} style={{ flex: 1 }} />
              <Button label="Saat blokla" icon="lock-closed-outline" variant="secondary" onPress={() => setBlockOpen(true)} style={{ flex: 1 }} />
            </View>
          }
        >
          <Text style={typography.heading}>{relativeDay(cal.date)}</Text>
          <Text style={[typography.caption, { marginTop: -8 }]}>{dayLong(cal.date)}</Text>
          {cal.items.length === 0 ? (
            <Empty title="Bu gün boş" text="Müşteri gelirse elle ekleyebilir ya da saatleri bloklayabilirsin." />
          ) : null}
        </ListScreen>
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
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  stripWrap: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  strip: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: 6 },
  day: { width: 52, alignItems: 'center', paddingVertical: 8, borderRadius: radius.md, gap: 2 },
  dayOn: { backgroundColor: colors.green },
  dayName: { fontSize: 12, fontWeight: '700', color: colors.muted },
  dayNum: { fontSize: 20, fontWeight: '800', color: colors.ink },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.green },
}));
