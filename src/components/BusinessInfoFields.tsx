import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Linking, Text, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { AUDIENCE_OPTIONS, CATEGORY_OPTIONS } from '../core/businessKind';
import { WEEKDAYS } from '../core/format';
import { mapsLink } from '../core/location';
import { radius, spacing } from '../core/theme';
import type { useBusinessEditor } from '../viewmodels/useBusinessEditor';
import { HoursPicker } from './HoursPicker';
import { KindPicker } from './KindPicker';
import { PhoneField } from './PhoneField';
import { Button, Chip, Field, SectionTitle } from './ui';

/**
 * İşletme bilgileri ve çalışma saatleri formu. İşletme profili düzenleme ve kurulum sihirbazı kullanır.
 * `skipKnown`: kurulumda kayıtta zaten sorulan ad, tür, kitle ve telefon tekrar sorulmaz; tek satır özet görünür.
 */
export function BusinessInfoFields({ vm, skipKnown = false }: { vm: ReturnType<typeof useBusinessEditor>; skipKnown?: boolean }) {
  const { typography } = useTheme();
  const f = vm.form;
  if (!f) return null;
  const hasPhone = !!f.phoneNumber?.trim();
  const kind = [f.name, CATEGORY_OPTIONS.find((o) => o.value === f.category)?.label, AUDIENCE_OPTIONS.find((o) => o.value === f.audience)?.label]
    .filter(Boolean)
    .join(' · ');
  return (
    <>
      {skipKnown ? (
        <Text style={typography.caption}>{kind}. Bunları kayıtta girdin; Menü &gt; İşletme profili'nden değiştirebilirsin.</Text>
      ) : (
        <>
          <Field label="İşletme adı" value={f.name} onChangeText={(v) => vm.set('name', v)} />
          <KindPicker
            category={f.category}
            audience={f.audience}
            onCategory={(v) => vm.set('category', v)}
            onAudience={(v) => vm.set('audience', v)}
          />
        </>
      )}
      {skipKnown && hasPhone ? null : (
        <PhoneField label="Telefon" value={f.phoneNumber} onChangeText={(v) => vm.set('phoneNumber', v)} landline hint="Cep ya da işletme telefonu; müşteri buradan arar." />
      )}
      <Field label="Adres" value={f.address} onChangeText={(v) => vm.set('address', v)} multiline autoCapitalize="words" placeholder="Mahalle, cadde/sokak, no · İlçe / İl" hint="Müşteri sayfasında böyle görünür; ilçe ve il yazmayı unutma." />
      <LocationBox vm={vm} />
      <Field label="Hakkında" value={f.bio} onChangeText={(v) => vm.set('bio', v)} multiline hint="Müşteriler seni tanısın: tecrüben, tarzın, özel hizmetlerin." />
      <Field label="Instagram" value={f.instagramUrl} onChangeText={(v) => vm.set('instagramUrl', v)} placeholder="https://instagram.com/…" autoCapitalize="none" keyboardType="url" />
      {skipKnown ? null : (
        <Field
          label="Hatırlatma mesajı notu"
          value={f.reminderNote}
          onChangeText={(v) => vm.set('reminderNote', v)}
          multiline
          maxLength={300}
          placeholder="Örn. Gelmeden 5 dk önce aramanız yeterli."
          hint="WhatsApp hatırlatmasının sonuna eklenir (konum işaretliyse harita linki de kendiliğinden gider). Kampanya veya reklam yazma."
        />
      )}

      <SectionTitle title="Çalışma saatleri" />
      <BusinessHoursFields vm={vm} />
    </>
  );
}

/** Açılış/kapanış saati ve kapalı günler (işletme profili formu ve ayrı "Çalışma saatleri" ekranı). */
export function BusinessHoursFields({ vm }: { vm: ReturnType<typeof useBusinessEditor> }) {
  const { typography } = useTheme();
  const s = useStyles();
  const f = vm.form;
  if (!f) return null;
  return (
    <>
      <HoursPicker
        start={f.workStartTime}
        end={f.workEndTime}
        onStart={(v) => vm.set('workStartTime', v)}
        onEnd={(v) => vm.set('workEndTime', v)}
      />
      <Text style={typography.label}>Kapalı günler</Text>
      <View style={s.wrap}>
        {WEEKDAYS.map((d) => (
          <Chip key={d.value} label={d.short} selected={f.closedDays.includes(d.value)} onPress={() => vm.toggleDay(d.value)} />
        ))}
      </View>
    </>
  );
}

/** İşletmenin haritadaki yeri: müşteri sayfasında harita ve "Yol tarifi" bunu kullanır. */
function LocationBox({ vm }: { vm: ReturnType<typeof useBusinessEditor> }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const f = vm.form!;
  const has = f.latitude != null && f.longitude != null;
  return (
    <View style={[s.loc, has && s.locOn]}>
      <View style={s.locHead}>
        <Ionicons name={has ? 'location' : 'location-outline'} size={22} color={has ? colors.brand2 : colors.muted} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={typography.subtitle}>{has ? 'İşletmenin konumu işaretli' : 'İşletmenin konumu'}</Text>
          <Text style={typography.caption}>
            {has ? 'Müşteri sayfasında haritada görünür, yol tarifi buraya götürür.' : 'İşletmedeyken bas; müşterilerin haritada seni bulsun.'}
          </Text>
        </View>
      </View>
      <Button
        label={has ? 'Konumu güncelle' : 'Şu an işletmedeyim, konumumu kullan'}
        icon="navigate-outline"
        variant={has ? 'ghost' : 'secondary'}
        small
        loading={vm.locating}
        onPress={vm.takeCurrentLocation}
      />
      {has ? (
        <Text
          accessibilityRole="link"
          style={s.locLink}
          onPress={() => Linking.openURL(mapsLink(f.latitude!, f.longitude!))}
        >
          Haritada kontrol et
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  loc: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, padding: spacing.md, gap: spacing.sm },
  locOn: { borderColor: colors.brand2 },
  locHead: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  locLink: { color: colors.brand2, fontWeight: '600', textAlign: 'center', paddingVertical: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
}));
