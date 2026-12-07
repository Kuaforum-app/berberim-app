import { useState } from 'react';

import { useSession } from '../context/SessionContext';
import { getStats } from '../services/panelService';
import { useResource } from './useResource';
import { useStaffList } from './useStaffList';

export const DONEMLER = [
  { key: 'hafta', label: 'Bu hafta' },
  { key: 'ay', label: 'Bu ay' },
  { key: 'ay3', label: 'Son 3 ay' },
] as const;

export type Donem = (typeof DONEMLER)[number]['key'];

/** Seçili dönemin başlangıç tarihi, 'YYYY-MM-DD'. Hafta pazartesi başlar; 3 ay = bu ay + önceki 2 ay. */
function donemBasi(donem: Donem): string {
  const now = new Date();
  let d: Date;
  if (donem === 'hafta') {
    const geri = (now.getDay() + 6) % 7; // pazartesiden bu yana geçen gün
    d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - geri);
  } else {
    d = new Date(now.getFullYear(), now.getMonth() - (donem === 'ay3' ? 2 : 0), 1);
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** İstatistik ekranı: dönem ve (yalnız sahip için) personel filtresiyle geçmiş randevu özeti. */
export function useStats() {
  const { isOwner } = useSession();
  const [donem, setDonem] = useState<Donem>('ay');
  const [staffId, setStaffId] = useState<number | null>(null);
  const ekip = useStaffList();
  const from = donemBasi(donem);
  const res = useResource(() => getStats(from, isOwner ? staffId : null), [from, staffId, isOwner]);
  return { ...res, donem, setDonem, staffId, setStaffId, ekip, isOwner };
}
