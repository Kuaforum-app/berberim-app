import { useEffect } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import * as owner from '../services/ownerService';
import * as panel from '../services/panelService';
import { useResource } from './useResource';

/** "Bugün" ekranı: STAFF kendi, OWNER tüm işletme özetini görür. */
export function useToday() {
  const { isOwner } = useSession();
  const { setPending } = useBadge();
  const res = useResource(() => (isOwner ? owner.getOwnerDashboard() : panel.getDashboard()), [isOwner]);
  useEffect(() => {
    if (res.data) setPending(res.data.pendingCount);
  }, [res.data, setPending]);
  return res;
}
