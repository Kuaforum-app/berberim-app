import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { Text } from 'react-native';

import { ApprovalSheets } from '../../components/ApprovalSheets';
import { AppointmentCard } from '../../components/AppointmentCard';
import { Empty, ErrorView, ListScreen, Loading } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { useApprovalFlow } from '../../viewmodels/useApprovalFlow';
import { useRequests } from '../../viewmodels/useRequests';

export function RequestsScreen() {
  const { typography } = useTheme();
  const { isOwner } = useSession();
  const { data, loading, error, reload, refresh, refreshing, silentReload } = useRequests();
  // Sekmeye her dönüşte güncel istekleri çek
  useFocusEffect(useCallback(() => void silentReload(), [silentReload]));
  const flow = useApprovalFlow();
  const s = useStyles();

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
      <Text style={s.section}>BEKLEYEN İSTEKLER{items.length ? ` · ${items.length}` : ''}</Text>
      <Text style={typography.caption}>Müşteriler saat önerisiyle istek gönderir. Süreyi sen belirleyip onaylarsın; onaylanana kadar o saat başkasına açık kalır.</Text>
      {items.length === 0 ? (
        <Empty icon="checkmark-done-outline" title="Bekleyen istek yok" text="Yeni istek geldiğinde burada görünür." />
      ) : null}
    </ListScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  section: { fontSize: 11, fontWeight: '700', letterSpacing: 1, color: colors.muted },
}));
