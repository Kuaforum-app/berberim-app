import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Button, Chip, Field, Screen } from '../../components/ui';
import { useTheme } from '../../context/ThemeContext';
import { dayNumber, dayShort } from '../../core/format';
import { useBlockTime } from '../../viewmodels/useBlockTime';

const HOURS = Array.from({ length: 29 }, (_, i) => {
  const m = 7 * 60 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
});

/** İzin / yemek molası gibi saatleri randevuya kapatır. */
export function BlockTimeScreen() {
  const { typography } = useTheme();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const vm = useBlockTime(route.params?.date, () => nav.goBack());

  return (
    <Screen footer={<Button label="Saatleri kapat" icon="lock-closed" onPress={vm.submit} loading={vm.busy} />}>
      {vm.isOwner && vm.staff.length > 1 ? (
        <View style={{ gap: 8 }}>
          <Text style={typography.heading}>Çalışan</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip label="Tüm işletme" selected={vm.staffId === null} onPress={() => vm.setStaffId(null)} />
            {vm.staff.map((st) => (
              <Chip key={st.id} label={st.fullName} selected={vm.staffId === st.id} onPress={() => vm.setStaffId(st.id)} />
            ))}
          </View>
        </View>
      ) : null}
      <Text style={typography.heading}>Gün</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {vm.days.map((d) => (
          <Chip key={d} label={`${dayShort(d)} ${dayNumber(d)}`} selected={d === vm.date} onPress={() => vm.setDate(d)} />
        ))}
      </ScrollView>
      <Text style={typography.heading}>Başlangıç</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {HOURS.slice(0, -1).map((t) => (
          <Chip key={t} label={t} selected={vm.from === t} onPress={() => vm.setFrom(t)} />
        ))}
      </View>
      <Text style={typography.heading}>Bitiş</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {HOURS.slice(1).map((t) => (
          <Chip key={t} label={t} selected={vm.to === t} onPress={() => vm.setTo(t)} disabled={t <= vm.from} />
        ))}
      </View>
      <Field label="Neden (isteğe bağlı)" value={vm.reason} onChangeText={vm.setReason} placeholder="Örn. yemek molası, izin" />
    </Screen>
  );
}
