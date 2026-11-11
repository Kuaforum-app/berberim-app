import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Button, Card, Chip, DurationStepper, Field, Screen } from '../../components/ui';
import { PhoneField } from '../../components/PhoneField';
import { dayNumber, dayShort, hm, money, phoneText } from '../../core/format';
import { spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { useManualAppointment } from '../../viewmodels/useManualAppointment';

export function ManualAppointmentScreen() {
  const { colors, typography } = useTheme();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const vm = useManualAppointment(route.params?.date, () => nav.goBack());

  return (
    <Screen footer={<Button label="Randevuyu ekle" icon="checkmark" onPress={vm.submit} loading={vm.busy} />}>
      {vm.isOwner && vm.staff.length > 1 ? (
        <Section title="Çalışan">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {vm.staff.map((st) => (
              <Chip key={st.id} label={st.fullName} selected={vm.staffId === st.id} onPress={() => vm.setStaffId(st.id)} />
            ))}
          </View>
        </Section>
      ) : null}

      <Section title="Müşteri">
        <Field label="Ad soyad" value={vm.name} onChangeText={vm.setName} placeholder="Müşterinin adı" autoCapitalize="words" />
        {vm.suggestions.length > 0 ? (
          <View style={{ gap: 6 }}>
            {vm.suggestions.map((c) => (
              <Card key={c.phone + c.name} onPress={() => vm.pickCustomer(c)} style={{ padding: spacing.md }}>
                <Text style={typography.subtitle}>{c.name}</Text>
                <Text style={typography.caption}>
                  {phoneText(c.phone)} · {c.visitCount} ziyaret
                </Text>
              </Card>
            ))}
          </View>
        ) : null}
        <PhoneField label="Telefon (isteğe bağlı)" value={vm.phone} onChangeText={vm.setPhone} />
      </Section>

      <Section title="Hizmetler">
        {vm.services.length === 0 ? (
          <Text style={typography.caption}>Önce Menü → Hizmetler bölümünden hizmet ekleyin.</Text>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {vm.services.filter((x) => x.active).map((sv) => (
              <Chip key={sv.id} label={`${sv.name} · ${money(sv.price)}`} selected={vm.serviceIds.includes(sv.id)} onPress={() => vm.toggleService(sv.id)} />
            ))}
          </View>
        )}
        {vm.price > 0 ? <Text style={typography.caption}>Toplam: {money(vm.price)}</Text> : null}
      </Section>

      <Section title="Süre">
        <DurationStepper value={vm.duration} onChange={vm.setDuration} />
      </Section>

      <Section title="Gün ve saat">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {vm.days.map((d) => (
            <Chip
              key={d}
              label={`${dayShort(d)} ${dayNumber(d)}`}
              selected={d === vm.date}
              muted={vm.isDayAvailable(d) === false}
              onPress={() => vm.setDate(d)}
            />
          ))}
        </ScrollView>
        {vm.customOpen ? null : vm.staffId == null ? (
          <Text style={typography.caption}>Boş saatleri görmek için çalışan seçin.</Text>
        ) : vm.slots === null ? (
          <Text style={typography.caption}>Boş saatler yükleniyor…</Text>
        ) : vm.slotsError ? (
          <View style={{ gap: 6 }}>
            <Text style={[typography.caption, { color: colors.danger }]}>Saatler alınamadı. İnternet bağlantını kontrol et.</Text>
            <Chip label="Tekrar dene" onPress={vm.retrySlots} />
          </View>
        ) : vm.slots.length === 0 ? (
          <Text style={[typography.caption, { color: colors.danger }]}>
            {vm.isDayAvailable(vm.date) === false
              ? 'Bu gün kapalı ya da dolu. Başka bir gün seç ya da aşağıdan saati elle yaz.'
              : 'Bu gün bu süre için boş saat kalmadı. Süreyi kısalt, başka gün seç ya da saati elle yaz.'}
          </Text>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {vm.slots.map((t) => (
              <Chip key={t} label={hm(t)} selected={vm.slot === t} onPress={() => vm.setSlot(t)} />
            ))}
          </View>
        )}
        <View style={{ flexDirection: 'row' }}>
          <Chip
            label={vm.customOpen ? 'Listeden seç' : 'Başka saat yaz'}
            selected={false}
            onPress={() => vm.setCustomOpen(!vm.customOpen)}
          />
        </View>
        {vm.customOpen ? (
          <Field
            label="Saat"
            value={vm.customTime}
            onChangeText={vm.setCustomTime}
            placeholder="Örn. 20:30"
            keyboardType="numbers-and-punctuation"
            hint="Mesai dışı veya kapalı gün için. Aynı saatte başka randevu varsa eklenmez."
          />
        ) : null}
      </Section>

      <Field label="Not (isteğe bağlı)" value={vm.note} onChangeText={vm.setNote} placeholder="Örn. sakal şekli" multiline />
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { typography } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={typography.heading}>{title}</Text>
      {children}
    </View>
  );
}
