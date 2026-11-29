import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Text } from 'react-native';

import { BusinessHoursFields } from '../../components/BusinessInfoFields';
import { Button, ErrorView, Loading, Screen } from '../../components/ui';
import { useTheme } from '../../context/ThemeContext';
import { useBusinessEditor } from '../../viewmodels/useBusinessEditor';
import { useUnsavedGuard } from '../../viewmodels/useUnsavedGuard';

/** Yalnız işletmenin açılış/kapanış saati ve kapalı günleri (Profil > Çalışma saatleri > Düzenle). */
export function BusinessHoursScreen() {
  const { typography } = useTheme();
  const vm = useBusinessEditor();
  useUnsavedGuard(vm.isDirty);
  const nav = useNavigation<any>();

  if (vm.loading && !vm.business) return <Loading />;
  if (vm.error && !vm.business) return <ErrorView message={vm.error} onRetry={vm.reload} />;
  if (!vm.form) return null;

  const save = async () => {
    if ((await vm.save()) && nav.canGoBack()) nav.goBack();
  };

  return (
    <Screen footer={<Button label="Kaydet" icon="save-outline" onPress={save} loading={vm.busy} />}>
      <Text style={typography.caption}>Müşteriler yalnız bu saatler içinde randevu isteyebilir. Personel kendi mesaisini Profilim'den bu aralıkta seçer.</Text>
      <BusinessHoursFields vm={vm} />
    </Screen>
  );
}
