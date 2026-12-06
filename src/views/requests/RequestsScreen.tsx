import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ApprovalSheets } from '../../components/ApprovalSheets';
import { AppointmentCard } from '../../components/AppointmentCard';
import { Empty, ErrorView, ListScreen, Loading, SectionTitle } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { useTheme } from '../../context/ThemeContext';
import { useApprovalFlow } from '../../viewmodels/useApprovalFlow';
import { useRequests } from '../../viewmodels/useRequests';

export function RequestsScreen() {
  const nav = useNavigation<any>();
  const { colors, typography } = useTheme();
  const { isOwner } = useSession();
  const { data, loading, error, reload, refresh, refreshing, silentReload } = useRequests();
  useFocusEffect(useCallback(() => void silentReload(), [silentReload]));
  const flow = useApprovalFlow();

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const items = data ?? [];

  return (
    <ListScreen
      data={items}
      renderItem={({ item }) => (
        <AppointmentCard
          item={item}
          showDay
          showStaff={isOwner}
          onApprove={() => flow.startApprove(item)}
          onReject={() => flow.startReject(item)}
        />
      )}
      keyExtractor={(item) => String(item.id)}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={<ApprovalSheets flow={flow} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <View />
        {items.length > 0 && (
          <View style={{ backgroundColor: colors.brand2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 }}>
            <Text style={{ ...typography.eyebrow, color: colors.onBrand }}>{items.length} yeni</Text>
          </View>
        )}
      </View>
      {items.length === 0 ? (
        <View style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 20, alignItems: 'center', gap: 10 }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.doneSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 20, color: colors.done }}>✓✓</Text>
          </View>
          <Text style={{ ...typography.subtitle, textAlign: 'center' }}>Tüm istekler tamam!</Text>
          <Text style={{ ...typography.caption, textAlign: 'center', color: colors.muted }}>
            Müşteriler QR'ı okuttuğunda istekleri anında buraya düşer. Daha fazla randevu için linkini paylaş.
          </Text>
          <Pressable
            style={{
              backgroundColor: colors.brand2 + '15',
              borderRadius: 999,
              paddingHorizontal: 16,
              paddingVertical: 8,
              marginTop: 4,
            }}
            onPress={() => nav.navigate('QuickQr')}
            accessibilityRole="button"
            accessibilityLabel="QR kodumu paylaş"
          >
            <Text style={{ ...typography.eyebrow, color: colors.brand2, fontSize: 12 }}>QR Kodumu Paylaş</Text>
          </Pressable>
        </View>
      ) : null}
    </ListScreen>
  );
}
