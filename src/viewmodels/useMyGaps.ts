import { useSession } from '../context/SessionContext';
import { todayIso } from '../core/format';
import { mergeSlots, type Gap } from '../core/today';
import * as panel from '../services/panelService';
import { useResource } from './useResource';

const STEP = 30; // sunucunun boş saat adımı (app.slot-minutes)

/** Bugün kalan boş aralıklarım (sahip de kendi personel kaydıyla). Hata olursa liste boş kalır.
 *  nowMs: ekranın dakikada bir yenilenen saati (geçmiş aralıklar atılır).
 *  staffIdOverride: sahipse belirli bir personelin boşluklarını getirmek için; null/undefined ise session.staffId kullanılır.
 *  Personel (STAFF) için bu parametre gönderilmez (API staffId beklemez). */
export function useMyGaps(nowMs: number, staffIdOverride?: number | null): { gaps: Gap[]; silentReload: () => Promise<void> } {
  const { session, isOwner } = useSession();
  const staffId = isOwner ? (staffIdOverride ?? session?.staffId) : undefined; // API: staffId yalnız sahip için
  const res = useResource(() => panel.getFreeSlots(todayIso(), STEP, staffId), [staffId]);
  const now = new Date(nowMs);
  const gaps = res.data ? mergeSlots(res.data, STEP, now.getHours() * 60 + now.getMinutes()) : [];
  return { gaps, silentReload: res.silentReload };
}
