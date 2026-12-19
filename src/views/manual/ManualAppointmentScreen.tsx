import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Button, Chip, DurationStepper, Field, Screen, SectionTitle, Switcher } from '../../components/ui';
import { DayChip } from '../../components/DayChip';
import { PhoneField } from '../../components/PhoneField';
import { hm, money, phoneText, relativeDay } from '../../core/format';
import { spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { comboConflict } from '../../core/combo';
import { useUnsavedGuard } from '../../viewmodels/useUnsavedGuard';
import { useManualAppointment } from '../../viewmodels/useManualAppointment';

export function ManualAppointmentScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const vm = useManualAppointment(route.params?.date, () => nav.goBack(), route.params?.time, route.params?.staffId);
  useUnsavedGuard(vm.isDirty);

  // Bugün ekranından duyulan cümle geldiyse form onunla DOLU açılır: hizmet/personel listesi
  // yüklendikten sonra BİR KEZ uygulanır. Kayıt yok; kullanıcı "Randevuyu ekle"ye basar.
  const voiceText = typeof route.params?.voiceText === 'string' ? route.params.voiceText : '';
  /** Ekran açılırken duyulan cümle "Duyduğum: ..." satırında kalsın. */
  const [initialHeard] = useState(voiceText);
  const applyVoiceRef = useRef(vm.applyVoice);
  const voiceAppliedRef = useRef(false);
  const servicesReady = vm.services.length > 0 && !vm.servicesLoading;
  useEffect(() => {
    applyVoiceRef.current = vm.applyVoice;
  }, [vm.applyVoice]);
  useEffect(() => {
    if (!voiceText || voiceAppliedRef.current || !servicesReady) return;
    voiceAppliedRef.current = true;
    applyVoiceRef.current(voiceText);
  }, [voiceText, servicesReady]);

  return (
    <Screen footer={<Button label="Randevuyu ekle" icon="checkmark-outline" onPress={vm.submit} loading={vm.busy} disabled={!vm.canSubmit} />}>
      {/* Bugün'deki "Sesle randevu"dan gelindiyse duyulan cümle görünsün (form o cümleyle dolu açıldı). */}
      {initialHeard ? (
        <Text style={[typography.caption, s.heard]} numberOfLines={2}>
          Duyduğum: “{initialHeard}”
        </Text>
      ) : null}

      {vm.isOwner && vm.staff.length > 1 ? (
        <View style={s.section}>
          <SectionTitle title="Çalışan" />
          <View style={s.chipRow}>
            {vm.staff.map((st) => (
              <Chip
                key={st.id}
                label={st.fullName}
                selected={vm.staffId === st.id}
                onPress={() => vm.setStaffId(st.id)}
              />
            ))}
          </View>
        </View>
      ) : null}

      <View style={s.section}>
        <SectionTitle title="Hizmet" />
        {vm.servicesLoading && vm.services.length === 0 ? (
          <Text style={typography.caption}>Hizmetler yükleniyor…</Text>
        ) : vm.services.length === 0 ? (
          <Text style={typography.caption}>Önce Menü → Hizmetler bölümünden hizmet ekle.</Text>
        ) : (
          <View style={s.chipRow}>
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
        {vm.price > 0 && <Text style={typography.caption}>Toplam: {money(vm.price)}</Text>}
      </View>

      <View style={s.section}>
        <SectionTitle title="Süre" />
        <DurationStepper value={vm.duration} onChange={vm.setDuration} />
      </View>

      {/* Gün: takvim ekranındaki şeridin aynısı. Saat listesiyle karışmasın diye çip değil. */}
      <View style={s.section}>
        <SectionTitle title="Gün" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip} style={s.stripWrap}>
          {vm.days.map((d) => (
            <DayChip
              key={d}
              date={d}
              selected={d === vm.date}
              reason={vm.dayReason(d)}
              lockClosed={false}
              onPress={() => vm.setDate(d)}
            />
          ))}
        </ScrollView>
      </View>

      <View style={s.section}>
        <SectionTitle title={`Saat · ${relativeDay(vm.date)}`} />
        {vm.customOpen ? null : vm.staffId == null ? (
          <Text style={typography.caption}>Boş saatleri görmek için çalışan seç.</Text>
        ) : vm.slots === null ? (
          <Text style={typography.caption}>Boş saatler yükleniyor…</Text>
        ) : vm.slotsError ? (
          <View style={s.errorRow}>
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
          <View style={s.chipRow}>
            {vm.slots.map((t) => (
              <Chip key={t} label={hm(t)} selected={vm.slot === t} onPress={() => vm.setSlot(t)} />
            ))}
          </View>
        )}
        <View style={s.chipRow}>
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
      </View>

      {/* Müşteri bilgisi isteğe bağlı: kapıdan gelen müşteri için ad yazmadan eklenir */}
      {vm.customerOpen ? (
        <View style={s.section}>
          <SectionTitle title="Müşteri (isteğe bağlı)" />
          <Field label="Ad soyad" value={vm.name} onChangeText={vm.setName} placeholder="Müşterinin adı" autoCapitalize="words" />
          {vm.suggestions.length > 0 ? (
            <View style={s.suggestions}>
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
          {vm.whatsappShown ? (
            <Switcher
              label="Müşteriye WhatsApp mesajı gitsin"
              value={vm.whatsapp}
              onChange={vm.setWhatsapp}
              hint="Onay ve hatırlatma HadiBakıma hattından gider. Müşteri istemiyorsa kapat."
            />
          ) : null}
          <Field label="Not (isteğe bağlı)" value={vm.note} onChangeText={vm.setNote} placeholder="Örn. sakal şekli" multiline />
        </View>
      ) : (
        <View style={s.chipRow}>
          <Chip label="+ Müşteri adı / telefon / not ekle" onPress={() => vm.setCustomerOpen(true)} />
        </View>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  heard: { fontStyle: 'italic' },
  section: { gap: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stripWrap: { borderBottomWidth: 1, borderBottomColor: colors.border },
  strip: { gap: 2, paddingVertical: spacing.sm },
  suggestions: { gap: 0 },
  suggestion: { paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 2 },
  errorRow: { gap: 6 },
}));
