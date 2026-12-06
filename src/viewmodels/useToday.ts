import { useEffect, useMemo } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import * as owner from '../services/ownerService';
import * as panel from '../services/panelService';
import { todayTotals } from '../core/today';
import { useResource } from './useResource';

/** "Bugün" ekranı: STAFF kendi, OWNER tüm işletme özetini görür.
 *  staffFilter: null ise tüm personel, number ise o personelin randevuları. */
export function useToday(staffFilter: number | null = null) {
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

  // Filtreleme: staffFilter verilmişse bugünkü randevuları o personele göre süz
  const filteredAppointments = useMemo(() => {
    if (!res.data) return [];
    if (staffFilter == null) return res.data.todayAppointments;
    return res.data.todayAppointments.filter((a) => a.staffId === staffFilter);
  }, [res.data, staffFilter]);

  /** Özet satırı: randevu sayısı, tamamlanan tutar, günün toplam tutarı (saf hesap: core/today.ts). */
  const totals = useMemo(() => todayTotals(filteredAppointments), [filteredAppointments]);

  return {
    ...res,
    data: res.data, // ham veri (tüm personel)
    appointments: filteredAppointments, // süzülmüş liste
    totals,
    closedDays: biz.data?.closedDays ?? [],
    businessLogo: biz.data?.logo ?? null,
  };
}
