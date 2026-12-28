import React from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useSession } from '../context/SessionContext';
import { useTheme } from '../context/ThemeContext';
import { hm, relativeDay } from '../core/format';
import { useFreeSlots } from '../viewmodels/useFreeSlots';
import { DayChip, MoreDaysChip } from './DayChip';
import { Chip, Sheet } from './ui';

const SURELER = [
  { value: 30, label: '30 dk' },
  { value: 60, label: '1 saat' },
  { value: 90, label: '1,5 saat' },
  { value: 120, label: '2 saat' },
];

function Icerik({
  initialStaffId,
  onPick,
}: {
  initialStaffId: number | null;
  onPick: (p: { date: string; time: string; staffId: number | null }) => void;
}) {
  const { typography } = useTheme();
  const { session } = useSession();
  const {
    isOwner,
    staff,
    staffId,
    setStaffId,
    date,
    setDate,
    days,
    canMoreDays,
    moreDays,
    dayReason,
    duration,
    setDuration,
    slots,
    error,
    retry,
  } = useFreeSlots(initialStaffId);

  return (
    <>
      {isOwner && staff.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {staff.map((st) => (
            <Chip
              key={st.id}
              label={st.id === session?.staffId ? 'Ben' : st.fullName}
              selected={staffId === st.id}
              onPress={() => setStaffId(st.id)}
            />
          ))}
        </ScrollView>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {days.map((d) => (
          <DayChip key={d} date={d} selected={d === date} reason={dayReason(d)} onPress={() => setDate(d)} />
        ))}
        {canMoreDays ? <MoreDaysChip onPress={moreDays} /> : null}
      </ScrollView>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {SURELER.map((s) => (
          <Chip key={s.value} label={s.label} selected={duration === s.value} onPress={() => setDuration(s.value)} />
        ))}
      </View>

      {slots === null ? (
        <Text style={typography.caption}>Boş saatler yükleniyor…</Text>
      ) : error ? (
        <>
          <Text style={typography.caption}>Saatler alınamadı. İnternet bağlantını kontrol et.</Text>
          <Chip label="Tekrar dene" onPress={retry} />
        </>
      ) : slots.length === 0 ? (
        <Text style={typography.caption}>Bu gün bu süreye boş saat yok.</Text>
      ) : (
        <>
          <Text style={typography.caption}>
            {relativeDay(date)} · {slots.length} boş saat
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {slots.map((t) => (
              <Chip key={t} label={hm(t)} onPress={() => onPick({ date, time: t.slice(0, 5), staffId })} />
            ))}
          </View>
          <Text style={typography.caption}>Saate dokun, randevuyu yaz.</Text>
        </>
      )}
    </>
  );
}

export function FreeSlotsSheet({
  visible,
  initialStaffId,
  onClose,
  onPick,
}: {
  visible: boolean;
  initialStaffId: number | null;
  onClose: () => void;
  onPick: (p: { date: string; time: string; staffId: number | null }) => void;
}) {
  return (
    <Sheet visible={visible} title="Boş saatler" onClose={onClose}>
      {visible ? <Icerik initialStaffId={initialStaffId} onPick={onPick} /> : null}
    </Sheet>
  );
}
