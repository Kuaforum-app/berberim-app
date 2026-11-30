import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Button, Chip, DurationStepper, Field, Screen, SectionTitle } from '../../components/ui';
import { PhoneField } from '../../components/PhoneField';
import { dayNumber, dayShort, hm, money, phoneText, relativeDay } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { comboConflict } from '../../core/combo';
import { useUnsavedGuard } from '../../viewmodels/useUnsavedGuard';
import { useManualAppointment } from '../../viewmodels/useManualAppointment';

/** Sunucudan gelen gun durumu kodlarinin ekranda gorunen karsiliklari. */
const GUN_DURUMU: Record<'FULL' | 'CLOSED' | 'ENDED' | 'UNAVAILABLE', string> = {
  FULL: 'Dolu',
  CLOSED: 'Kapalı',
  ENDED: 'Mesai bitti',
  UNAVAILABLE: 'Kapalı',
};


export function ManualAppointmentScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const vm = useManualAppointment(route.params?.date, () => nav.goBack(), route.params?.time, route.params?.staffId);
  useUnsavedGuard(vm.isDirty);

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

      <Section title="Hizmet">
        {vm.servicesLoading && vm.services.length === 0 ? (
          <Text style={typography.caption}>Hizmetler yükleniyor…</Text>
        ) : vm.services.length === 0 ? (
          <Text style={typography.caption}>Önce Menü → Hizmetler bölümünden hizmet ekleyin.</Text>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {vm.services.filter((x) => x.active).map((sv) => (
              <Chip
                key={sv.id}
                label={`${sv.name} · ${money(sv.price)}`}
                selected={vm.serviceIds.includes(sv.id)}
                disabled={comboConflict(vm.services, vm.serviceIds, sv.id)}
                onPress={() => vm.toggleService(sv.id)}
              />
            ))}
          </View>
        )}
        {vm.price > 0 ? <Text style={typography.caption}>Toplam: {money(vm.price)}</Text> : null}
      </Section>

      <Section title="Süre">
        <DurationStepper value={vm.duration} onChange={vm.setDuration} />
      </Section>

      {/* Gün: takvim ekranındaki şeridin aynısı. Saat listesiyle karışmasın diye çip değil. */}
      <Section title="Gün">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip} style={s.stripWrap}>
          {vm.days.map((d) => {
            const on = d === vm.date;
            const kapali = vm.isDayAvailable(d) === false;
            const reason = vm.dayReason(d);
            const reasonText = reason ? GUN_DURUMU[reason] : null;
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${dayShort(d)} ${dayNumber(d)}${reasonText ? `, ${reasonText.toLocaleLowerCase('tr-TR')}` : kapali ? ', kapalı ya da dolu' : ''}`}
                onPress={() => vm.setDate(d)}
                style={[s.day, on && s.dayOn, kapali && !on && { opacity: 0.45 }]}
              >
                <Text style={[s.dayName, on && { color: colors.onBrand }]}>{dayShort(d)}</Text>
                <Text style={[s.dayNum, on && { color: colors.onBrand }]}>{dayNumber(d)}</Text>
                {reasonText ? (
                  <Text style={[s.dayReason, on && { color: colors.onBrand }]} numberOfLines={1}>{reasonText}</Text>
                ) : (
                  <View style={{ height: 11 }} />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </Section>

      <Section title={`Saat · ${relativeDay(vm.date)}`}>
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

      {/* Müşteri bilgisi isteğe bağlı: kapıdan gelen müşteri için ad yazmadan eklenir */}
      {vm.customerOpen ? (
        <Section title="Müşteri (isteğe bağlı)">
          <Field label="Ad soyad" value={vm.name} onChangeText={vm.setName} placeholder="Müşterinin adı" autoCapitalize="words" />
          {vm.suggestions.length > 0 ? (
            <View style={{ gap: 0 }}>
              {vm.suggestions.map((c) => (
                <Pressable
                  key={c.phone + c.name}
                  accessibilityRole="button"
                  accessibilityLabel={`${c.name}, ${c.visitCount} ziyaret`}
                  onPress={() => vm.pickCustomer(c)}
                  style={({ pressed }) => [s.suggestion, pressed && { backgroundColor: colors.neutralSoft }]}
                >
                  <Text style={typography.subtitle}>{c.name}</Text>
                  <Text style={typography.caption}>
                    {phoneText(c.phone)} · {c.visitCount} ziyaret
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <PhoneField label="Telefon (isteğe bağlı)" value={vm.phone} onChangeText={vm.setPhone} />
          <Field label="Not (isteğe bağlı)" value={vm.note} onChangeText={vm.setNote} placeholder="Örn. sakal şekli" multiline />
        </Section>
      ) : (
        <View style={{ flexDirection: 'row' }}>
          <Chip label="+ Müşteri adı / telefon / not ekle" onPress={() => vm.setCustomerOpen(true)} />
        </View>
      )}
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <SectionTitle title={title} />
      {children}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  // Gun secimi: takvim ekranindaki seridin aynisi. Ince alt cizgi, kutu yok.
  stripWrap: { borderBottomWidth: 1, borderBottomColor: colors.border },
  strip: { gap: 2, paddingVertical: spacing.sm },
  day: { width: 46, minHeight: 48, paddingVertical: 6, borderRadius: radius.md, gap: 3, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.green },
  dayName: { fontSize: 11, fontWeight: '600', color: colors.muted },
  dayNum: { fontSize: 15, fontWeight: '700', color: colors.ink },
  dayReason: { fontSize: 9, fontWeight: '700', color: colors.muted },
  suggestion: { paddingVertical: spacing.sm + 2, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 2 },
}));
