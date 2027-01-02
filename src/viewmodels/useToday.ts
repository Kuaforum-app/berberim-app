import { useEffect, useMemo } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { todayIso } from '../core/format';
import * as owner from '../services/ownerService';
import * as panel from '../services/panelService';
import { syncWidgetSnapshot } from '../services/widgetBridge';
import { todayTotals } from '../core/today';
import { buildWidgetSnapshot } from '../core/widget';
import { useResource } from './useResource';

/** "Bugün" ekranı: STAFF kendi, OWNER tüm işletme özetini görür.
 *  staffFilter: null ise tüm personel, number ise o personelin randevuları. */
export function useToday(staffFilter: number | null = null) {
  const { isOwner, session } = useSession();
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

  // Android ana ekran widget'ını güncel tut (filtre değişse de widget işletme/kişi özetini korur).
  useEffect(() => {
    if (!res.data || !session) return;
    const today = todayIso();
    const dow = new Date(`${today}T12:00:00`).getDay() || 7;
    const closedToday = (biz.data?.closedDays ?? []).includes(dow);
    const snap = buildWidgetSnapshot({
      businessName: session.businessName,
      date: res.data.date || today,
      appointments: res.data.todayAppointments,
      pendingCount: res.data.pendingCount,
      closedToday,
      staffId: isOwner ? null : session.staffId,
      nowMs: Date.now(),
    });
    syncWidgetSnapshot(snap);
  }, [res.data, biz.data?.closedDays, session, isOwner]);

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
