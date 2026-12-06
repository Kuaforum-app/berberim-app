import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Button, Chip, DurationStepper, Field, Screen, SectionTitle } from '../../components/ui';
import { DayChip } from '../../components/DayChip';
import { PhoneField } from '../../components/PhoneField';
import { hm, money, phoneText, relativeDay } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { comboConflict } from '../../core/combo';
import { useUnsavedGuard } from '../../viewmodels/useUnsavedGuard';
import { useManualAppointment } from '../../viewmodels/useManualAppointment';
import { useVoiceInput } from '../../viewmodels/useVoiceInput';

export function ManualAppointmentScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const vm = useManualAppointment(route.params?.date, () => nav.goBack(), route.params?.time, route.params?.staffId);
  useUnsavedGuard(vm.isDirty);
  const voice = useVoiceInput(vm.applyVoice);
  const [showHelp, setShowHelp] = useState(false);

  // "Sesle randevu ekle" kısayolundan gelindiyse dinlemeyi bir kez kendiliğinden başlat.
  const autoVoiceRef = useRef(false);
  const autoVoice = route.params?.voice === true;
  const voiceAvailable = voice.available;
  const voiceStart = voice.start;
  useEffect(() => {
    if (!autoVoice || !voiceAvailable || autoVoiceRef.current) return;
    autoVoiceRef.current = true;
    voiceStart();
  }, [autoVoice, voiceAvailable, voiceStart]);

  return (
    <Screen footer={<Button label="Randevuyu ekle" icon="checkmark-outline" onPress={vm.submit} loading={vm.busy} disabled={!vm.canSubmit} />}>
      {/* Sesle doldur: cihazda tanıma servisi yoksa düğme hiç görünmez */}
      {voice.available ? (
        <View style={s.voice}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={voice.listening ? 'Dinlemeyi bitir' : 'Sesle doldur'}
            accessibilityHint={
              voice.listening
                ? 'Söylemeyi bitirdiğinde dokun; duyduğum cümle forma yazılır'
                : 'Mikrofona dokunup randevuyu söyle: gün, saat, müşteri, hizmet'
            }
            onPress={voice.listening ? voice.stop : voice.start}
            style={({ pressed }) => [
              s.voiceBtn,
              voice.listening && { backgroundColor: colors.brand2, borderColor: colors.brand2 },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name={voice.listening ? 'stop-circle-outline' : 'mic-outline'}
              size={20}
              color={voice.listening ? colors.onBrand : colors.brand2}
            />
            <Text style={[s.voiceLabel, voice.listening && { color: colors.onBrand }]}>
              {voice.listening ? 'Dinliyorum… bitince dokun' : 'Sesle doldur'}
            </Text>
          </Pressable>
          {voice.listening && voice.transcript ? (
            <Text style={[typography.caption, s.italic]} numberOfLines={2}>
              {voice.transcript}
            </Text>
          ) : null}
          {!voice.listening && voice.heard ? (
            <Text style={typography.caption} numberOfLines={2}>
              Duyduğum: “{voice.heard}”
            </Text>
          ) : null}
          {!voice.listening && !voice.heard && voice.missed ? (
            <Text style={[typography.caption, { color: colors.danger }]}>Anlaşılamadı, tekrar dene.</Text>
          ) : null}
          {!voice.listening ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Neler söyleyebilirim?"
                accessibilityState={{ expanded: showHelp }}
                onPress={() => setShowHelp((v) => !v)}
                style={({ pressed }) => [s.helpToggle, pressed && { opacity: 0.7 }]}
              >
                <Text style={[typography.caption, s.helpToggleLabel]}>Neler söyleyebilirim?</Text>
                <Ionicons name={showHelp ? 'chevron-up' : 'chevron-down'} size={16} color={colors.brand2} />
              </Pressable>
              {showHelp ? (
                <View style={s.helpBox}>
                  <Text style={typography.caption}>• Yarın saat 3’te Ahmet Yılmaz, saç sakal</Text>
                  <Text style={typography.caption}>• Cuma 10 buçukta Mehmet’e Zeynep Kaya, boya</Text>
                  <Text style={typography.caption}>• Bugün akşam 7’de Can Öztürk sakal, 0532 123 45 67</Text>
                  <Text style={typography.caption}>• 15 Aralık sabah 9’da cilt bakımı</Text>
                  <Text style={[typography.caption, s.helpHint]}>
                    Gün, saat, hizmet, müşteri adı ve telefon söyleyebilirsin. Personel için adın sonuna -e ekle (Mehmet’e).
                  </Text>
                </View>
              ) : null}
            </>
          ) : null}
        </View>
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
  voice: { gap: 6 },
  voiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  voiceLabel: { fontSize: 15, fontWeight: '600', color: colors.brand2 },
  helpToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
  },
  helpToggleLabel: { color: colors.brand2, fontWeight: '600' },
  helpBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  helpHint: { color: colors.muted },
  italic: { fontStyle: 'italic' },
  section: { gap: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stripWrap: { borderBottomWidth: 1, borderBottomColor: colors.border },
  strip: { gap: 2, paddingVertical: spacing.sm },
  suggestions: { gap: 0 },
  suggestion: { paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 2 },
  errorRow: { gap: 6 },
}));
