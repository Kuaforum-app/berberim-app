import React from 'react';
import { Text, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { CLOSE_TIMES, OPEN_TIMES, timeLabel, withCurrent, withinBusiness } from '../core/hours';
import { Chip } from './ui';

/**
 * Açılış (05–12) ve kapanış (17–24) saatleri, 1 saatlik aralıklarla.
 * `businessOpen`/`businessClose` verilirse seçenekler işletmenin saatlerine daraltılır: personel
 * işletme kapalıyken bir saat seçip sunucudan hata almasın.
 */
export function HoursPicker({
  start,
  end,
  onStart,
  onEnd,
  startLabel = 'Açılış',
  endLabel = 'Kapanış',
  businessOpen,
  businessClose,
}: {
  start: string;
  end: string;
  onStart: (v: string) => void;
  onEnd: (v: string) => void;
  startLabel?: string;
  endLabel?: string;
  /** İşletmenin açılış saati: daha erken seçenekler gizlenir. */
  businessOpen?: string | null;
  /** İşletmenin kapanış saati: daha geç seçenekler gizlenir. */
  businessClose?: string | null;
}) {
  const { typography } = useTheme();
  const s = useStyles();
  return (
    <>
      <Text style={typography.caption}>{startLabel}</Text>
      <View style={s.wrap}>
        {withCurrent(withinBusiness(OPEN_TIMES, businessOpen, businessClose, 'open'), start).map((t) => (
          <Chip key={`o${t}`} label={timeLabel(t)} selected={start === t} onPress={() => onStart(t)} />
        ))}
      </View>
      <Text style={typography.caption}>{endLabel}</Text>
      <View style={s.wrap}>
        {withCurrent(withinBusiness(CLOSE_TIMES, businessOpen, businessClose, 'close'), end).map((t) => (
          <Chip key={`k${t}`} label={timeLabel(t)} selected={end === t} onPress={() => onEnd(t)} disabled={t <= start} />
        ))}
      </View>
    </>
  );
}

const useStyles = makeStyles(() => ({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
}));
