import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { BusinessInfoFields } from '../../components/BusinessInfoFields';
import { CoverAvatarEditor, WorksEditor } from '../../components/PhotoEditor';
import { ServicesEditor } from '../../components/ServicesEditor';
import { Button, ErrorView, Loading, Screen, SectionTitle } from '../../components/ui';
import { openableWebUrl, SHOW_PLANS } from '../../core/config';
import { useUnsavedGuard } from '../../viewmodels/useUnsavedGuard';
import { useBusinessEditor } from '../../viewmodels/useBusinessEditor';
import { usePhotoSetup } from '../../viewmodels/usePhotoSetup';
import { useServices } from '../../viewmodels/useServices';
import { makeStyles, useTheme } from '../../context/ThemeContext';


export function BusinessProfileScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const vm = useBusinessEditor();
  useUnsavedGuard(vm.isDirty);
  const photos = usePhotoSetup();
  const services = useServices();
  const nav = useNavigation<any>();
  const fromSetup = !!useRoute<any>().params?.setup;
  const save = async () => {
    if ((await vm.save()) && nav.canGoBack()) nav.goBack();
  };
  if (vm.loading && !vm.business) return <Loading />;
  if (vm.error && !vm.business) return <ErrorView message={vm.error} onRetry={vm.reload} />;
  const b = vm.business;
  const f = vm.form;
  if (!b || !f) return null;

  return (
    <Screen footer={<Button label={fromSetup ? 'Kaydet ve devam et' : 'Değişiklikleri kaydet'} icon="save-outline" onPress={save} loading={vm.busy} />}>
      {photos.business ? <CoverAvatarEditor vm={photos} /> : <Loading />}

      <Pressable accessibilityRole="button" onPress={() => Linking.openURL(openableWebUrl(b.publicUrl))} style={({ pressed }) => [s.previewLink, pressed && { opacity: 0.85 }]}>
        <Ionicons name="globe-outline" size={20} color={colors.brand2} />
        <View style={{ flex: 1 }}>
          <Text style={[typography.subtitle, { color: colors.brand2 }]}>Müşteri gözüyle gör</Text>
          <Text style={typography.caption}>Kaydedilmiş sayfayı tarayıcıda açar.</Text>
        </View>
        <Ionicons name="open-outline" size={18} color={colors.brand2} />
      </Pressable>

      <SectionTitle title="Temel bilgiler" />
      <BusinessInfoFields vm={vm} />

      {b.whatsappAvailable ? (
        <>
          <SectionTitle title="Müşteri mesajları" />
          {b.whatsappAllowed === false ? (
            <View style={s.previewLink}>
              <Ionicons name={SHOW_PLANS ? 'lock-closed-outline' : 'notifications-outline'} size={20} color={colors.brand2} />
              <Text style={[typography.caption, { flex: 1 }]}>
                {SHOW_PLANS
                  ? 'Otomatik WhatsApp onay ve hatırlatma Pro pakette. Şimdi randevuya 2 saat kala personele "müşteriye hatırlat" bildirimi gelir.'
                  : 'Randevuya 2 saat kala personele "müşteriye hatırlat" bildirimi gelir.'}
              </Text>
              {SHOW_PLANS ? <Button label="Paketleri gör" small onPress={() => nav.navigate('Plan')} /> : null}
            </View>
          ) : (
            <View style={s.previewLink}>
              <Ionicons name="logo-whatsapp" size={20} color={colors.brand2} />
              <Text style={[typography.caption, { flex: 1 }]}>
                Randevu onayı ve hatırlatmalar müşterine HadiBakıma'nın WhatsApp hattından otomatik gider. Müşteri istemezse WhatsApp'tan İSTEMİYORUM yazar.
              </Text>
            </View>
          )}
        </>
      ) : null}

      {photos.business ? <WorksEditor vm={photos} numbered={false} /> : null}

      <SectionTitle title="Hizmetler ve fiyatlar" />
      <Text style={typography.caption}>Hizmete dokunup fiyatını değiştirebilirsin. Değişiklikler anında kaydedilir.</Text>
      {services.loading && !services.data ? <Loading /> : <ServicesEditor vm={services} />}

      <Pressable accessibilityRole="button" onPress={() => nav.navigate('Staff')} style={({ pressed }) => [s.previewLink, pressed && { opacity: 0.85 }]}>
        <Ionicons name="people-outline" size={20} color={colors.brand2} />
        <View style={{ flex: 1 }}>
          <Text style={[typography.subtitle, { color: colors.brand2 }]}>Ekibi yönet</Text>
          <Text style={typography.caption}>Personel ekle, davet et ya da düzenle.</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.brand2} />
      </Pressable>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  previewLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.soft,
    borderRadius: 14,
    padding: 16,
  },
}));
