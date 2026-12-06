import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ServicesEditor } from '../../components/ServicesEditor';
import { ErrorView, Loading, Screen } from '../../components/ui';
import { useTheme } from '../../context/ThemeContext';
import { useServices } from '../../viewmodels/useServices';
import { radius, spacing } from '../../core/theme';

export function ServicesScreen() {
  const { colors, typography } = useTheme();
  const vm = useServices();
  if (vm.loading && !vm.data) return <Loading />;
  if (vm.error && !vm.data) return <ErrorView message={vm.error} onRetry={vm.reload} />;

  return (
    <Screen
      refreshing={vm.refreshing}
      onRefresh={vm.refresh}
      footer={
        <View style={{ paddingBottom: spacing.xs }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tek işlem ekle"
            onPress={vm.openNew}
            style={({ pressed }) => [
              {
                width: '100%',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                paddingVertical: spacing.md,
                borderRadius: radius.pill,
                backgroundColor: colors.brand2,
              },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Ionicons name="add" size={18} color={colors.onBrand} />
            <Text style={{ color: colors.onBrand, fontSize: 11, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' }}>Tek işlem ekle</Text>
          </Pressable>
        </View>
      }
    >
      <Text style={typography.caption}>Müşteriler bu listeden seçim yapar. Süre sadece tahmindir; asıl süreyi onay sırasında sen belirlersin.</Text>
      <ServicesEditor vm={vm} addLink={false} />
    </Screen>
  );
}
