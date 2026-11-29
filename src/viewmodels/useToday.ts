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
  // Kapalı günler (1 = Pzt … 7 = Paz) ve başlıktaki işletme logosu. Personel işletme bilgisini okuyamaz: boş kalır.
  const biz = useResource(
    () => (isOwner ? owner.getBusiness().then((b) => ({ closedDays: b.closedDays, logo: b.avatarUrl })) : Promise.resolve({ closedDays: [] as number[], logo: null })),
    [isOwner],
    'staff',
  );
  useEffect(() => {
    if (res.data) setPending(res.data.pendingCount);
  }, [res.data, setPending]);
  return { ...res, closedDays: biz.data?.closedDays ?? [], businessLogo: biz.data?.logo ?? null };
}
