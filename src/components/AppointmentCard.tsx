import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { hm, minutesText, money, phoneText, relativeDay } from '../core/format';
import { spacing } from '../core/theme';
import type { Appointment } from '../models/types';
import { Button, Card, Pill, StatusBadge } from './ui';

interface Props {
  item: Appointment;
  showDay?: boolean;
  showStaff?: boolean;
  onPress?: () => void;
  onApprove?: () => void;
  onReject?: () => void;
}

const MAX_FONT = 1.3;

export function AppointmentCard({ item, showDay, showStaff, onPress, onApprove, onReject }: Props) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const pending = item.status === 'PENDING' && !item.proposedStartTime;
  const timeText = pending ? `${hm(item.startTime)} civarı` : `${hm(item.startTime)} – ${hm(item.endTime)}`;

  const phoneHandled = useRef(false);
  const [rejectArmed, setRejectArmed] = useState(false);

  function handleCardPress() {
    if (phoneHandled.current) {
      phoneHandled.current = false;
      return;
    }
    onPress?.();
  }

  function callCustomer() {
    phoneHandled.current = true;
    if (item.customerPhone) Linking.openURL(`tel:${item.customerPhone}`);
  }

  const actions = [
    ...(item.customerPhone ? [{ label: 'Müşteriyi ara', run: () => void Linking.openURL(`tel:${item.customerPhone}`) }] : []),
    ...(pending && onApprove ? [{ label: 'Onayla', run: onApprove }] : []),
    ...(pending && onReject ? [{ label: 'Başka saat iste', run: () => setRejectArmed(true) }] : []),
  ];

  const a11yLabel = `${item.customerName}, ${showDay ? relativeDay(item.startTime.slice(0, 10)) + ' ' : ''}${timeText}, ${item.services.map((x) => x.name).join(', ') || 'hizmet seçilmedi'}${pending ? ', onay bekliyor' : ''}`;

  return (
    <Card onPress={onPress ? handleCardPress : undefined} a11yLabel={a11yLabel} actions={actions} style={s.card}>
      <View style={s.row}>
        <View style={s.time}>
          <Text style={[s.timeText, pending && { color: colors.brand2 }]} maxFontSizeMultiplier={MAX_FONT}>
            {hm(item.startTime)}
          </Text>
          {!pending ? (
            <Text style={typography.caption} maxFontSizeMultiplier={MAX_FONT}>
              {minutesText(item.durationMinutes)}
            </Text>
          ) : null}
        </View>
        <View style={[s.stripe, { backgroundColor: getStripeColor() }]} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
            <Text style={[typography.subtitle, { flex: 1 }]} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT}>
              {item.customerName}
            </Text>
            {item.totalPrice > 0 ? (
              <Text style={[typography.valueSm, { color: colors.ink }]} maxFontSizeMultiplier={MAX_FONT}>
                {money(item.totalPrice)}
              </Text>
            ) : null}
          </View>
          <Text style={typography.caption} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT}>
            {item.services.map((x) => x.name).join(', ') || 'Hizmet seçilmedi'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}>
            <Text style={typography.caption} maxFontSizeMultiplier={MAX_FONT}>
              {showDay ? `${relativeDay(item.startTime.slice(0, 10))} · ` : ''}
              {timeText}
              {showStaff && item.staffAssigned !== false ? ` · ${item.staffName}` : ''}
            </Text>
            {item.customerRemindedAt ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="checkmark-outline" size={16} color={colors.done} />
                <Text style={typography.caption} maxFontSizeMultiplier={MAX_FONT}>
                  hatırlatıldı
                </Text>
              </View>
            ) : null}
            {item.proposedStartTime ? (
              <Text style={typography.caption} maxFontSizeMultiplier={MAX_FONT}>
                {' · öneri: '}{hm(item.proposedStartTime)}
              </Text>
            ) : null}
          </View>
          {pending ? (
            <Pill label="Onay bekliyor" tone="pending" />
          ) : item.status !== 'CONFIRMED' ? (
            <StatusBadge status={item.status} />
          ) : null}
          {item.staffAssigned === false ? (
            <View style={s.manual}>
              <Ionicons name="people-outline" size={16} color={colors.warning} />
              <Text style={[typography.caption, { color: colors.warning }]} maxFontSizeMultiplier={MAX_FONT}>
                Personel seçilmedi · onaylarken sen ata
              </Text>
            </View>
          ) : null}
          {item.source === 'MANUAL' ? (
            <View style={s.manual}>
              <Ionicons name="create-outline" size={16} color={colors.muted} />
              <Text style={typography.caption} maxFontSizeMultiplier={MAX_FONT}>
                Elle eklendi
              </Text>
            </View>
          ) : null}
          {item.customerPhone ? (
            <Pressable
              onPress={callCustomer}
              accessibilityRole="button"
              accessibilityLabel={`${item.customerName} kişisini ara ${phoneText(item.customerPhone)}`}
              hitSlop={10}
              style={s.phone}
            >
              <Ionicons name="call-outline" size={20} color={colors.brand2} />
              <Text style={[typography.link, { color: colors.brand2 }]} maxFontSizeMultiplier={MAX_FONT}>
                {phoneText(item.customerPhone)}
              </Text>
            </Pressable>
          ) : null}
          {item.note ? (
            <Text style={[typography.caption, { fontStyle: 'italic' }]} maxFontSizeMultiplier={MAX_FONT}>
              “{item.note}”
            </Text>
          ) : null}
          {pending && (onApprove || onReject) ? (
            rejectArmed ? (
              <View style={s.actions}>
                <Text style={[typography.caption, s.rejectAsk]} maxFontSizeMultiplier={MAX_FONT}>
                  Müşteriye “başka bir saat seç” mesajı gönderilsin mi?
                </Text>
                <View style={s.actionsRow}>
                  <Button label="Vazgeç" variant="secondary" small onPress={() => setRejectArmed(false)} style={{ flex: 1 }} />
                  <Button
                    label="Evet, gönder"
                    small
                    onPress={() => {
                      setRejectArmed(false);
                      onReject?.();
                    }}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ) : (
              <View style={s.actionsRow}>
                {onReject ? (
                  <Button
                    label="Başka saat iste"
                    variant="secondary"
                    small
                    onPress={() => setRejectArmed(true)}
                    style={{ flex: 1 }}
                  />
                ) : null}
                {onApprove ? <Button label="Onayla" small onPress={onApprove} style={{ flex: 1.4 }} icon="checkmark" /> : null}
              </View>
            )
          ) : null}
        </View>
      </View>
    </Card>
  );

  function getStripeColor() {
    if (pending) return colors.pending;
    if (['COMPLETED', 'NO_SHOW', 'CANCELED', 'REJECTED'].includes(item.status)) return colors.border;
    return colors.brand2;
  }
}

const useStyles = makeStyles((colors, { typography }) => ({
  card: { padding: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  time: { width: 46, alignItems: 'flex-start' },
  timeText: { ...typography.valueSm, color: colors.ink },
  stripe: { width: 3, borderRadius: 2 },
  manual: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  phone: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44 },
  actions: { marginTop: spacing.sm, gap: spacing.sm },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  rejectAsk: { ...typography.subtitle },
}));
