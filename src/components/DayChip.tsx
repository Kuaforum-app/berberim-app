import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { dayNumber, dayShort } from '../core/format';
import { radius } from '../core/theme';
import type { DayAvailability } from '../models/types';

/** Sunucu gün durumu kodlarının ekranda görünen karşılıkları. */
const GUN_DURUMU: Record<NonNullable<DayAvailability['reason']>, string> = {
  FULL: 'Dolu',
  CLOSED: 'Kapalı',
  ENDED: 'Mesai bitti',
  UNAVAILABLE: 'Kapalı',
};

/**
 * Gün şeridi çipi: takvim ekranındaki gün şeridinin küçük hâli (gün adı + gün numarası + durum yazısı).
 *
 * <b>Neden ortak:</b> Elle randevu ekle, "Saati değiştir" ve "Mola ekle" aynı günü aynı görselle
 * göstermeli. Kapalı gün soluk çizilir ve altında "Kapalı" yazar; `lockClosed` açıkken seçilemez
 * (elle saati yazılabildiği için Elle randevu ekle bu kilidi kapatır).
 */
export function DayChip({
  date,
  selected,
  reason,
  lockClosed = true,
  onPress,
}: {
  date: string;
  selected?: boolean;
  /** Sunucudan gelen gün durumu (yoksa bilinmiyor: soluk gösterilmez). */
  reason?: DayAvailability['reason'];
  /** Kapalı gün dokunulamaz mı (varsayılan: evet). */
  lockClosed?: boolean;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  const reasonText = reason ? GUN_DURUMU[reason] : null;
  const kapali = reason === 'CLOSED' || reason === 'UNAVAILABLE';
  const off = lockClosed && kapali;
  // Kapalı/dolu gün soluk: seçilemeyen kapalı gün, elle saat yazılabilen ekranda dokunulabilir kalır.
  const soluk = !!reason && !selected;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: off }}
      accessibilityLabel={`${dayShort(date)} ${dayNumber(date)}${reasonText ? `, ${reasonText.toLocaleLowerCase('tr-TR')}` : ''}`}
      onPress={off ? undefined : onPress}
      disabled={off}
      style={[s.day, selected && s.dayOn, soluk && { opacity: 0.45 }]}
    >
      <Text style={[s.dayName, selected && { color: colors.onBrand }]}>{dayShort(date)}</Text>
      <Text style={[s.dayNum, selected && { color: colors.onBrand }]}>{dayNumber(date)}</Text>
      {reasonText ? (
        <Text style={[s.dayReason, selected && { color: colors.onBrand }]} numberOfLines={1}>
          {reasonText}
        </Text>
      ) : (
        <View style={s.reasonGap} />
      )}
    </Pressable>
  );
}

/** Şeridin sonundaki "Daha ileri" düğmesi: şeridi 14 gün uzatır. */
export function MoreDaysChip({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Daha ileri günleri göster" onPress={onPress} style={[s.day, s.more]}>
      <Ionicons name="calendar-outline" size={18} color={colors.muted} />
      <Text style={s.dayReason}>Daha ileri</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  day: { width: 46, minHeight: 48, paddingVertical: 6, borderRadius: radius.md, gap: 3, alignItems: 'center', justifyContent: 'center' },
  more: { width: 72, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border },
  dayOn: { backgroundColor: colors.brand2 },
  dayName: { ...typography.eyebrow, color: colors.muted },
  dayNum: { ...typography.valueSm, color: colors.ink },
  dayReason: { fontSize: 11, fontWeight: '600', color: colors.muted },
  reasonGap: { height: 11 },
}));
