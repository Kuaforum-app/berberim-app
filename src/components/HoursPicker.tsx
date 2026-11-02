import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CLOSE_TIMES, OPEN_TIMES, timeLabel, withCurrent } from '../core/hours';
import { typography } from '../core/theme';
import { Chip } from './ui';

/** Açılış (05–12) ve kapanış (17–24) saatleri, 1 saatlik aralıklarla. */
export function HoursPicker({
  start,
  end,
  onStart,
  onEnd,
  startLabel = 'Açılış',
  endLabel = 'Kapanış',
}: {
  start: string;
  end: string;
  onStart: (v: string) => void;
  onEnd: (v: string) => void;
  startLabel?: string;
  endLabel?: string;
}) {
  return (
    <>
      <Text style={typography.caption}>{startLabel}</Text>
      <View style={s.wrap}>
        {withCurrent(OPEN_TIMES, start).map((t) => (
          <Chip key={`o${t}`} label={timeLabel(t)} selected={start === t} onPress={() => onStart(t)} />
        ))}
      </View>
      <Text style={typography.caption}>{endLabel}</Text>
      <View style={s.wrap}>
        {withCurrent(CLOSE_TIMES, end).map((t) => (
          <Chip key={`k${t}`} label={timeLabel(t)} selected={end === t} onPress={() => onEnd(t)} disabled={t <= start} />
        ))}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
