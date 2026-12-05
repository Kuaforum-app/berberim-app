import React from 'react';
import { Text } from 'react-native';

import { ServicesEditor } from '../../components/ServicesEditor';
import { Button, ErrorView, Loading, Screen } from '../../components/ui';
import { useTheme } from '../../context/ThemeContext';
import { useServices } from '../../viewmodels/useServices';

export function ServicesScreen() {
  const { typography } = useTheme();
  const vm = useServices();
  if (vm.loading && !vm.data) return <Loading />;
  if (vm.error && !vm.data) return <ErrorView message={vm.error} onRetry={vm.reload} />;

  return (
    <Screen refreshing={vm.refreshing} onRefresh={vm.refresh} footer={<Button label="Tek işlem ekle" icon="add" onPress={vm.openNew} />}>
      <Text style={typography.caption}>Müşteriler bu listeden seçim yapar. Süre sadece tahmindir; asıl süreyi onay sırasında sen belirlersin.</Text>
      <ServicesEditor vm={vm} addLink={false} />
    </Screen>
  );
}
