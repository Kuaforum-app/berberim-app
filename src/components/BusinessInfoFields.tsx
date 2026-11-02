import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { WEEKDAYS } from '../core/format';
import { typography } from '../core/theme';
import type { useBusinessEditor } from '../viewmodels/useBusinessEditor';
import { Chip, Field, SectionTitle } from './ui';
import { HoursPicker } from './HoursPicker';
import { PhoneField } from './PhoneField';

/** İşletme bilgileri ve çalışma saatleri formu. İşletme profili düzenleme ve kurulum sihirbazı kullanır. */
export function BusinessInfoFields({ vm }: { vm: ReturnType<typeof useBusinessEditor> }) {
  const f = vm.form;
  if (!f) return null;
  return (
    <>
      <Field label="İşletme adı" value={f.name} onChangeText={(v) => vm.set('name', v)} />
      <PhoneField label="Telefon" value={f.phoneNumber} onChangeText={(v) => vm.set('phoneNumber', v)} landline hint="Cep ya da dükkân telefonu; müşteri buradan arar." />
      <Field label="Adres" value={f.address} onChangeText={(v) => vm.set('address', v)} multiline />
      <Field label="Hakkında" value={f.bio} onChangeText={(v) => vm.set('bio', v)} multiline hint="Müşteriler seni tanısın: tecrüben, tarzın, özel hizmetlerin." />
      <Field label="Instagram" value={f.instagramUrl} onChangeText={(v) => vm.set('instagramUrl', v)} placeholder="https://instagram.com/…" autoCapitalize="none" keyboardType="url" />

      <SectionTitle title="Çalışma saatleri" />
      <HoursPicker
        start={f.workStartTime}
        end={f.workEndTime}
        onStart={(v) => vm.set('workStartTime', v)}
        onEnd={(v) => vm.set('workEndTime', v)}
      />
      <Text style={typography.caption}>Kapalı günler</Text>
      <View style={s.wrap}>
        {WEEKDAYS.map((d) => (
          <Chip key={d.value} label={d.short} selected={f.closedDays.includes(d.value)} onPress={() => vm.toggleDay(d.value)} />
        ))}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
