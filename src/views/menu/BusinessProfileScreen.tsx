import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { BusinessInfoFields } from '../../components/BusinessInfoFields';
import { CoverAvatarEditor, WorksEditor } from '../../components/PhotoEditor';
import { ServicesEditor } from '../../components/ServicesEditor';
import { Button, ErrorView, Loading, Screen, SectionTitle } from '../../components/ui';
import { openableWebUrl } from '../../core/config';
import { radius, spacing } from '../../core/theme';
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
  // Kurulumdan açıldıysa buton metni "devam et" olur
  const fromSetup = !!useRoute<any>().params?.setup;
  const save = async () => {
    // Kaydedince bir önceki ekrana dön (önizleme, Menü ya da kurulum listesi)
    if ((await vm.save()) && nav.canGoBack()) nav.goBack();
  };
  if (vm.loading && !vm.business) return <Loading />;
  if (vm.error && !vm.business) return <ErrorView message={vm.error} onRetry={vm.reload} />;
  const b = vm.business;
  const f = vm.form;
  if (!b || !f) return null;

  return (
    <Screen footer={<Button label={fromSetup ? 'Kaydet ve devam et' : 'Değişiklikleri kaydet'} icon="save-outline" onPress={save} loading={vm.busy} />}>
      {/* Müşterinin QR'ı okutunca tarayıcıda gördüğü gerçek sayfa (kaydedilmiş hali) */}
      <Pressable accessibilityRole="button" onPress={() => Linking.openURL(openableWebUrl(b.publicUrl))} style={({ pressed }) => [s.previewLink, pressed && { opacity: 0.85 }]}>
        <Ionicons name="globe-outline" size={20} color={colors.green} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.green, fontWeight: '700' }}>Müşteri gözüyle gör</Text>
          <Text style={typography.caption}>Müşterinin tarayıcıda gördüğü sayfayı açar (kaydedilmiş hali).</Text>
        </View>
        <Ionicons name="open-outline" size={18} color={colors.green} />
      </Pressable>

      <SectionTitle title="Temel bilgiler" />
      <BusinessInfoFields vm={vm} />

      <SectionTitle title="Profil ve kapak fotoğrafı" />
      {photos.business ? <CoverAvatarEditor vm={photos} /> : <Loading />}

      {photos.business ? <WorksEditor vm={photos} numbered={false} /> : null}

      {/* Hizmetler kendi alt sayfasında anında kaydedilir; alttaki buton yalnız işletme bilgilerini kaydeder */}
      <SectionTitle title="Hizmetler ve fiyatlar" />
      <Text style={typography.caption}>Hizmete dokunup fiyatını değiştirebilirsin. Bu değişiklikler anında kaydedilir.</Text>
      {services.loading && !services.data ? <Loading /> : <ServicesEditor vm={services} />}
      <Button label="Hizmet ekle" icon="add" variant="secondary" onPress={services.openNew} />

      <Pressable accessibilityRole="button" onPress={() => nav.navigate('Staff')} style={({ pressed }) => [s.previewLink, pressed && { opacity: 0.85 }]}>
        <Ionicons name="people-outline" size={20} color={colors.green} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.green, fontWeight: '700' }}>Ekibi yönet</Text>
          <Text style={typography.caption}>Çalışan ekle, davet et ya da düzenle.</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.green} />
      </Pressable>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  previewLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.soft,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
}));
