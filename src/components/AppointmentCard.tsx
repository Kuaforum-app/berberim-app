import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { hm, minutesText, money, phoneText, relativeDay } from '../core/format';
import { spacing } from '../core/theme';
import type { Appointment } from '../models/types';
import { Button, StatusBadge } from './ui';

interface Props {
  item: Appointment;
  showDay?: boolean;
  showStaff?: boolean;
  onPress?: () => void;
  onApprove?: () => void;
  onReject?: () => void;
}

/**
 * Sistem yazısı büyütüldüğünde kart ölçüleri taşmasın diye üst sınır.
 * Sınırsız büyümede saat kolonu ve rozetler üst üste biniyordu.
 */
const MAX_FONT = 1.3;

/** Randevu özeti. Bekleyen isteklerde "Onayla / Reddet" kısayolları gösterir. */
export function AppointmentCard({ item, showDay, showStaff, onPress, onApprove, onReject }: Props) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const pending = item.status === 'PENDING';
  const timeText = pending ? `${hm(item.startTime)} civarı` : `${hm(item.startTime)} – ${hm(item.endTime)}`;

  /**
   * Telefon numarası kartın İÇİNDE ayrı bir dokunma hedefi. İç içe Pressable'larda içteki
   * dokunma bazı Android sürümlerinde karta da iletilip iki eylem birden çalıştırıyordu
   * (arama açılırken randevu detayı da açılıyordu). Telefona basıldığında bu bayrak kalkar,
   * kartın onPress'i tek seferliğine yutulur.
   */
  const phoneHandled = useRef(false);

  /** "Reddet" geri alınamaz: tek dokunuşla müşteri kaybettirmesin diye iki adımlı onay. */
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
    <Pressable
      onPress={onPress ? handleCardPress : undefined}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={a11yLabel}
      accessibilityActions={actions.map((a) => ({ name: a.label, label: a.label }))}
      onAccessibilityAction={(e) => actions.find((a) => a.label === e.nativeEvent.actionName)?.run()}
      style={({ pressed }) => [s.wrap, pressed && !!onPress && { backgroundColor: colors.neutralSoft }]}
    >
      <View style={s.row}>
        <View style={s.time}>
          <Text style={[s.timeText, pending && { color: colors.brand2 }]} maxFontSizeMultiplier={MAX_FONT}>
            {hm(item.startTime)}
          </Text>
          {!pending ? (
            <Text style={[typography.caption, { fontSize: 11 }]} maxFontSizeMultiplier={MAX_FONT}>
              {minutesText(item.durationMinutes)}
            </Text>
          ) : null}
        </View>
        <View style={[s.stripe, { backgroundColor: getStripeColor() }, pending && { opacity: 0.6 }]} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text style={[typography.body, { fontWeight: '700', flex: 1 }]} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT}>
              {item.customerName}
            </Text>
            {item.totalPrice > 0 ? (
              <Text style={[typography.body, { fontWeight: '700' }]} maxFontSizeMultiplier={MAX_FONT}>
                {money(item.totalPrice)}
              </Text>
            ) : null}
          </View>
          <Text style={typography.caption} numberOfLines={2} maxFontSizeMultiplier={MAX_FONT}>
            {item.services.map((x) => x.name).join(', ') || 'Hizmet seçilmedi'}
          </Text>
          <Text style={typography.caption} maxFontSizeMultiplier={MAX_FONT}>
            {showDay ? `${relativeDay(item.startTime.slice(0, 10))} · ` : ''}
            {timeText}
            {showStaff && item.staffAssigned !== false ? ` · ${item.staffName}` : ''}
            {item.customerRemindedAt ? ' · hatırlatıldı ✓' : ''}
            {item.proposedStartTime ? ` · öneri: ${hm(item.proposedStartTime)}` : ''}
          </Text>
          {pending ? (
            <Text style={[typography.caption, { color: colors.brand2, fontWeight: '600' }]} maxFontSizeMultiplier={MAX_FONT}>
              Onay bekliyor
            </Text>
          ) : item.status !== 'CONFIRMED' ? (
            <StatusBadge status={item.status} />
          ) : null}
          {item.staffAssigned === false ? (
            <View style={s.manual}>
              <Ionicons name="people-outline" size={12} color={colors.warning} />
              <Text style={[typography.caption, { color: colors.warning, fontWeight: '700' }]} maxFontSizeMultiplier={MAX_FONT}>
                Personel seçilmedi · onaylarken sen ata
              </Text>
            </View>
          ) : null}
          {item.source === 'MANUAL' ? (
            <View style={s.manual}>
              <Ionicons name="create-outline" size={12} color={colors.muted} />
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
              <Ionicons name="call-outline" size={14} color={colors.green} />
              <Text style={[typography.caption, { color: colors.green, fontWeight: '700' }]} maxFontSizeMultiplier={MAX_FONT}>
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
    </Pressable>
  );

  function getStripeColor() {
    if (pending) return colors.brand2;
    if (['COMPLETED', 'NO_SHOW', 'CANCELED', 'REJECTED'].includes(item.status)) return colors.border;
    return colors.green;
  }
}

const useStyles = makeStyles((colors) => ({
  wrap: { paddingVertical: spacing.sm + 2, borderBottomWidth: 1, borderBottomColor: colors.border },
  row: { flexDirection: 'row', gap: spacing.md },
  time: { width: 46, alignItems: 'flex-start' },
  timeText: { fontSize: 13, fontWeight: '800', color: colors.ink },
  stripe: { width: 3, borderRadius: 2 },
  manual: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  phone: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 28 },
  actions: { marginTop: spacing.sm, gap: spacing.sm },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  rejectAsk: { color: colors.ink, fontWeight: '700' },
}));

