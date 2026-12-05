import * as owner from '../services/ownerService';
import * as panel from '../services/panelService';
import { useSession } from '../context/SessionContext';
import type { Business, StaffProfile } from '../models/types';
import { useResource } from './useResource';

/**
 * Günün kapanış saati ("HH:mm") — mola/erken bitiş gibi saat seçimlerini mesai sonuyla sınırlamak için.
 *
 * Kaynak mevcut çalışma saatleri verisi: personelin kendi saatleri varsa o, yoksa işletmenin kapanışı.
 * `staffId` verilirse (sahip başka bir personel için işlem yapıyorsa) o personelin saatleri kullanılır.
 * Veri yoksa `null` döner; çağıran taraf eski (sınırsız) davranışı korur.
 */
export function useWorkHours(staffId: number | null) {
  const { isOwner, session } = useSession();

  const me = useResource<StaffProfile>(() => panel.getMyProfile(), [], 'profile');
  const business = useResource<Business | null>(
    () => (isOwner ? owner.getBusiness() : Promise.resolve(null)),
    [isOwner],
    'staff',
  );
  const staff = useResource<StaffProfile[]>(
    () => (isOwner ? owner.getAllStaff() : Promise.resolve([])),
    [isOwner],
    'staff',
  );

  /** İşlemin yapılacağı personelin kaydı: seçili personel → kendi kaydım. */
  const staffRecord = (): StaffProfile | null => {
    if (staffId != null) {
      const found = (staff.data ?? []).find((s) => s.id === staffId);
      if (found) return found;
      if (staffId === session?.staffId) return me.data ?? null;
      return null;
    }
    if (!isOwner) return me.data ?? null;
    return null;
  };

  /** İşletme kapanışı: sahip işletme ucundan, personel kendi profilindeki işletme bilgisinden okur. */
  const businessClose = (): string | null => {
    const raw = business.data?.workEndTime ?? me.data?.business?.workEndTime ?? null;
    return raw ? raw.slice(0, 5) : null;
  };

  const closeAt = (_date: string): string | null => {
    const person = staffRecord();
    const own = person?.workEndTime ?? null;
    const b = businessClose();
    if (own) {
      // Personel saati işletme kapanışını aşamaz (sunucu da kırpıyor)
      return b && own > b ? b : own.slice(0, 5);
    }
    return b;
  };

  return { closeAt, businessClose, loading: me.loading || business.loading };
}
