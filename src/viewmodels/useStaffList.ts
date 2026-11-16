import { useSession } from '../context/SessionContext';
import type { StaffBrief } from '../models/types';
import { getStaff } from '../services/panelService';
import { useResource } from './useResource';

/** Sahibin ekip listesi (takvim ve istatistikteki personel filtresi). Çalışan için ve yüklenemezse boş liste. */
export function useStaffList(): StaffBrief[] {
  const { isOwner } = useSession();
  const res = useResource<StaffBrief[]>(() => (isOwner ? getStaff() : Promise.resolve([])), [isOwner], 'staff');
  return res.data ?? [];
}
