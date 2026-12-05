import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Chip, ErrorView, Field, Loading, Screen, SectionTitle, Sheet, Switcher } from '../../components/ui';
import { useGridTile } from '../../viewmodels/useGridTile';
import { HoursPicker } from '../../components/HoursPicker';
import { PasswordField } from '../../components/PasswordField';
import { PhoneField } from '../../components/PhoneField';
import { mediaUrl } from '../../core/api/client';
import { WEEKDAYS } from '../../core/format';
import { timeLabel } from '../../core/hours';
import { radius, spacing } from '../../core/theme';
import { useSession } from '../../context/SessionContext';
import { useUnsavedGuard } from '../../viewmodels/useUnsavedGuard';
import { useMyProfile } from '../../viewmodels/useMyProfile';
import { makeStyles, useTheme } from '../../context/ThemeContext';

export function MyProfileScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const grid = useGridTile(3, 8);
  const vm = useMyProfile();
  useUnsavedGuard(vm.isDirty);
  const nav = useNavigation<any>();
  // Hoş geldin / kurulumdan açıldıysa buton metni "devam et" olur
  const fromSetup = !!useRoute<any>().params?.setup;
  const { isOwner } = useSession();
  const save = async () => {
    if (!(await vm.save())) return;
    // Kurulumda sahip: profil kaydedilince müşterinin göreceği sayfanın önizlemesine geç
    if (fromSetup && isOwner) nav.replace('Preview');
    // Diğer durumlarda bir önceki ekrana dön (Menü, Bugün)
    else if (nav.canGoBack()) nav.goBack();
  };
  const [pwOpen, setPwOpen] = useState(false);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');

  if (vm.loading && !vm.profile) return <Loading />;
  if (vm.error && !vm.profile) return <ErrorView message={vm.error} onRetry={vm.reload} />;
  const p = vm.profile;
  const f = vm.form;
  if (!p || !f) return null;

  return (
    <Screen footer={<Button label={fromSetup ? 'Kaydet ve devam et' : 'Kaydet'} icon="save-outline" onPress={save} loading={vm.busy} />}>
      <Pressable accessibilityRole="button" onPress={vm.changeAvatar} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Avatar name={p.fullName} url={p.avatarUrl} size={68} />
        <Text style={[typography.link, { color: colors.brand2 }]}>Fotoğrafı değiştir</Text>
      </Pressable>

      {/* Mesai en üstte: en sık değişen ayar */}
      <SectionTitle title="Mesai saatlerim" />
      <Switcher label="İşletme saatlerini kullan" value={f.useBusinessHours} onChange={(v) => vm.set('useBusinessHours', v)} hint="Kapalıysa kendi saatlerini seçersin." />
      {!f.useBusinessHours ? (
        <>
          {vm.businessHours.open && vm.businessHours.close ? (
            <Text style={typography.caption}>
              İşletme {timeLabel(vm.businessHours.open)}–{timeLabel(vm.businessHours.close)} açık; saatlerin bu aralığın
              dışına çıkamaz.
            </Text>
          ) : null}
          <HoursPicker
            start={f.workStartTime}
            end={f.workEndTime}
            onStart={(v) => vm.set('workStartTime', v)}
            onEnd={(v) => vm.set('workEndTime', v)}
            startLabel="Başlangıç"
            endLabel="Bitiş"
            businessOpen={vm.businessHours.open}
            businessClose={vm.businessHours.close}
          />
        </>
      ) : null}
      <Text style={typography.eyebrow}>İzin günlerim</Text>
      <View style={s.wrap}>
        {WEEKDAYS.map((d) => (
          <Chip key={d.value} label={d.short} selected={f.offDays.includes(d.value)} onPress={() => vm.toggleOff(d.value)} />
        ))}
      </View>

      <SectionTitle title="Bilgilerim" />
      <Field label="Ad soyad" value={f.fullName} onChangeText={(v) => vm.set('fullName', v)} />
      <Field label="Ünvan" value={f.title} onChangeText={(v) => vm.set('title', v)} placeholder="Örn. Usta berber" />
      <PhoneField label="Telefon" value={f.phoneNumber} onChangeText={(v) => vm.set('phoneNumber', v)} />
      <Field label="Deneyim (yıl)" value={f.experienceYears} onChangeText={(v) => vm.set('experienceYears', v.replace(/\D/g, ''))} keyboardType="number-pad" />
      <Field label="Hakkımda" value={f.bio} onChangeText={(v) => vm.set('bio', v)} multiline />

      <SectionTitle title="Verdiğim hizmetler" />
      <View style={s.wrap}>
        {vm.services.map((sv) => (
          <Chip key={sv.id} label={sv.name} selected={vm.serviceIds.includes(sv.id)} onPress={() => vm.toggleService(sv.id)} />
        ))}
      </View>

      <SectionTitle title="Çalışmalarım" action={{ label: '+ Ekle', onPress: vm.addWork }} />
      <View style={s.grid} onLayout={grid.onLayout}>
        {p.portfolioImages.map((u) => (
          <View key={u} style={[s.tile, grid.tile]}>
            <Image source={{ uri: mediaUrl(u) ?? undefined }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            <Pressable accessibilityRole="button" accessibilityLabel="Fotoğrafı sil" style={s.remove} onPress={() => vm.removeWork(u)} hitSlop={10}>
              <Ionicons name="close-outline" size={16} color={colors.white} />
            </Pressable>
          </View>
        ))}
      </View>

      <Button label="Şifreyi değiştir" variant="ghost" icon="key-outline" onPress={() => setPwOpen(true)} />

      <Sheet
        visible={pwOpen}
        title="Şifreyi değiştir"
        onClose={() => setPwOpen(false)}
        footer={
          <Button
            label="Değiştir"
            loading={vm.busy}
            onPress={async () => {
              if (await vm.changePassword(oldPw, newPw)) {
                setPwOpen(false);
                setOldPw('');
                setNewPw('');
              }
            }}
          />
        }
      >
        <PasswordField label="Mevcut şifre" value={oldPw} onChangeText={setOldPw} strength={false} />
        <PasswordField label="Yeni şifre" value={newPw} onChangeText={setNewPw} />
      </Sheet>
    </Screen>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.neutralSoft },
  remove: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center' },
}));
