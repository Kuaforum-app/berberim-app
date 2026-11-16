import { useState } from 'react';

import { useSession } from '../context/SessionContext';
import { getStats } from '../services/panelService';
import { useResource } from './useResource';
import { useStaffList } from './useStaffList';

export const DONEMLER = [
  { key: 'ay3', label: 'Son 3 ay' },
  { key: 'ay6', label: 'Son 6 ay' },
  { key: 'yil', label: 'Bu yıl' },
] as const;

export type Donem = (typeof DONEMLER)[number]['key'];

/** Seçili dönemin başlangıç tarihi, 'YYYY-MM-DD'. */
function donemBasi(donem: Donem): string {
  const now = new Date();
  const d =
    donem === 'yil'
      ? new Date(now.getFullYear(), 0, 1)
      : new Date(now.getFullYear(), now.getMonth() - (donem === 'ay3' ? 2 : 5), 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** İstatistik ekranı: dönem ve (yalnız sahip için) personel filtresiyle geçmiş randevu özeti. */
export function useStats() {
  const { isOwner } = useSession();
  const [donem, setDonem] = useState<Donem>('ay6');
  const [staffId, setStaffId] = useState<number | null>(null);
  const ekip = useStaffList();
  const from = donemBasi(donem);
  const res = useResource(() => getStats(from, isOwner ? staffId : null), [from, staffId, isOwner]);
  return { ...res, donem, setDonem, staffId, setStaffId, ekip, isOwner };
}
