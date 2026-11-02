import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { hm, minutesText, money, phoneText, relativeDay } from '../core/format';
import { colors, spacing, typography } from '../core/theme';
import type { Appointment } from '../models/types';
import { Button, Card, StatusBadge } from './ui';

interface Props {
  item: Appointment;
  showDay?: boolean;
  showStaff?: boolean;
  onPress?: () => void;
  onApprove?: () => void;
  onReject?: () => void;
}

/** Randevu özeti. Bekleyen isteklerde "Onayla / Reddet" kısayolları gösterir. */
export function AppointmentCard({ item, showDay, showStaff, onPress, onApprove, onReject }: Props) {
  const pending = item.status === 'PENDING';
  const timeText = pending ? `${hm(item.startTime)} civarı` : `${hm(item.startTime)} – ${hm(item.endTime)}`;
  return (
    <Card onPress={onPress} style={pending ? { borderColor: colors.warning } : undefined}>
      <View style={s.row}>
        <View style={s.time}>
          <Text style={s.timeText}>{hm(item.startTime)}</Text>
          {!pending ? <Text style={typography.caption}>{minutesText(item.durationMinutes)}</Text> : null}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={s.titleRow}>
            <Text style={[typography.subtitle, { flex: 1 }]} numberOfLines={1}>
              {item.customerName}
            </Text>
            <StatusBadge status={item.status} />
          </View>
          <Text style={typography.caption} numberOfLines={2}>
            {item.services.map((x) => x.name).join(', ') || 'Hizmet seçilmedi'}
          </Text>
          <Text style={typography.caption}>
            {showDay ? `${relativeDay(item.startTime.slice(0, 10))} · ` : ''}
            {timeText}
            {showStaff && item.staffAssigned !== false ? ` · ${item.staffName}` : ''}
            {item.totalPrice > 0 ? ` · ${money(item.totalPrice)}` : ''}
          </Text>
          {item.staffAssigned === false ? (
            <View style={s.manual}>
              <Ionicons name="people-outline" size={12} color={colors.warning} />
              <Text style={[typography.caption, { color: colors.warning, fontWeight: '700' }]}>Berber seçilmedi · onaylarken sen ata</Text>
            </View>
          ) : null}
          {item.source === 'MANUAL' ? (
            <View style={s.manual}>
              <Ionicons name="create-outline" size={12} color={colors.muted} />
              <Text style={typography.caption}>Elle eklendi</Text>
            </View>
          ) : null}
          {item.customerPhone ? (
            <Text style={[typography.caption, { color: colors.green, fontWeight: '600' }]} onPress={() => Linking.openURL(`tel:${item.customerPhone}`)}>
              {phoneText(item.customerPhone)}
            </Text>
          ) : null}
          {item.note ? <Text style={[typography.caption, { fontStyle: 'italic' }]}>“{item.note}”</Text> : null}
        </View>
      </View>
      {pending && (onApprove || onReject) ? (
        <View style={s.actions}>
          {onReject ? <Button label="Reddet" variant="danger" small onPress={onReject} style={{ flex: 1 }} /> : null}
          {onApprove ? <Button label="Onayla" small onPress={onApprove} style={{ flex: 1.4 }} icon="checkmark" /> : null}
        </View>
      ) : null}
    </Card>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  time: { width: 62, alignItems: 'flex-start' },
  timeText: { fontSize: 20, fontWeight: '800', color: colors.ink },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  manual: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
});
