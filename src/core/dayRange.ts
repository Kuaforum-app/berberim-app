/** Gün şeridi bu adımla uzar. */
export const DAY_STEP = 14;
/** Bugün dahil; sunucudaki app.booking-window-days=60 ile eş. */
export const MAX_DAYS = 61;

/** Takvimde ertesi gün (UTC ile hesaplanır, yerel saatten bağımsız). */
export function nextDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + 1));
  const yy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Sunucu tek istekte en fazla 31 gün döner; collectDays birden fazla istekle
 * toplam `total` güne kadar veri toplar. Boş yanıtta durur.
 */
export async function collectDays<T extends { date: string }>(
  load: (count: number, from?: string) => Promise<T[]>,
  total: number,
): Promise<T[]> {
  const result: T[] = [];
  let from: string | undefined;
  while (result.length < total) {
    const count = Math.min(total - result.length, 31);
    const batch = await load(count, from);
    if (batch.length === 0) break;
    result.push(...batch);
    from = nextDay(batch[batch.length - 1].date);
  }
  return result.slice(0, total);
}
