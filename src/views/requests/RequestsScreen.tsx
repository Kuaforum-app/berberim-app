import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { Text } from 'react-native';

import { ApprovalSheets } from '../../components/ApprovalSheets';
import { AppointmentCard } from '../../components/AppointmentCard';
import { Empty, ErrorView, ListScreen, Loading, SectionTitle } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { useTheme } from '../../context/ThemeContext';
import { useApprovalFlow } from '../../viewmodels/useApprovalFlow';
import { useRequests } from '../../viewmodels/useRequests';

export function RequestsScreen() {
  const { typography } = useTheme();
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
      <SectionTitle title={`BEKLEYEN İSTEKLER${items.length ? ` · ${items.length}` : ''}`} />
      <Text style={typography.caption}>Müşteriler saat önerisiyle istek gönderir. Süreyi sen belirleyip onaylarsın; onaylanana kadar o saat başkasına açık kalır.</Text>
      {items.length === 0 ? (
        <Empty icon="checkmark-done-outline" title="Bekleyen istek yok" text="Yeni istek geldiğinde burada görünür." />
      ) : null}
    </ListScreen>
  );
}
