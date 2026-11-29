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
  // Gün şeridinde kapalı günler (1 = Pzt … 7 = Paz). Personel işletme bilgisini okuyamaz: boş kalır.
  const biz = useResource(() => (isOwner ? owner.getBusiness().then((b) => b.closedDays) : Promise.resolve([] as number[])), [isOwner], 'staff');
  useEffect(() => {
    if (res.data) setPending(res.data.pendingCount);
  }, [res.data, setPending]);
  return { ...res, closedDays: biz.data ?? [] };
}
