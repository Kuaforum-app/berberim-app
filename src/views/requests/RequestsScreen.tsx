import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { Text } from 'react-native';

import { ApprovalSheets } from '../../components/ApprovalSheets';
import { AppointmentCard } from '../../components/AppointmentCard';
import { Empty, ErrorView, Loading, Screen } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { typography } from '../../core/theme';
import { useApprovalFlow } from '../../viewmodels/useApprovalFlow';
import { useRequests } from '../../viewmodels/useRequests';

export function RequestsScreen() {
  const { isOwner } = useSession();
  const { data, loading, error, reload, refresh, refreshing, silentReload } = useRequests();
  // Sekmeye her dönüşte güncel istekleri çek
  useFocusEffect(useCallback(() => void silentReload(), [silentReload]));
  const flow = useApprovalFlow();

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Text style={typography.caption}>Müşteriler saat önerisiyle istek gönderir. Süreyi sen belirleyip onaylarsın; onaylanana kadar o saat başkasına açık kalır.</Text>
      {!data || data.length === 0 ? (
        <Empty icon="checkmark-done-outline" title="Bekleyen istek yok" text="Yeni istek geldiğinde burada görünür." />
      ) : (
        data.map((a) => <AppointmentCard key={a.id} item={a} showDay showStaff={isOwner} onApprove={() => flow.startApprove(a)} onReject={() => flow.startReject(a)} />)
      )}
      <ApprovalSheets flow={flow} />
    </Screen>
  );
}
