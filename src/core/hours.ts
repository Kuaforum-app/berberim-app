/**
 * Çalışma saati seçenekleri: 1 saatlik aralıklarla açılış 05:00–12:00, kapanış 17:00–24:00.
 * "24:00" sunucuya 23:59 olarak gider (gece yarısına kadar açık demektir).
 */
export const MIDNIGHT = '23:59';

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${String(from + i).padStart(2, '0')}:00`);

export const OPEN_TIMES = range(5, 12);
export const CLOSE_TIMES = [...range(17, 23), MIDNIGHT];

/** Ekranda gösterilecek saat: 23:59 → 24:00. */
export function timeLabel(t: string): string {
  const v = t.slice(0, 5);
  return v === MIDNIGHT ? '24:00' : v;
}

/** Listede olmayan eski bir değer (ör. 09:30) seçili kaldıysa onu da gösterir. */
export function withCurrent(list: string[], current: string | undefined): string[] {
  if (!current || list.includes(current)) return list;
  return [...list, current].sort();
}

/**
 * Seçenekleri işletmenin açılış–kapanış aralığına daraltır. `edge` hangi listeyi daralttığını söyler:
 * açılış listesine işletmenin açılış saati, kapanış listesine kapanış saati eklenir (listede yoksa,
 * ör. işletme 09:30 açılıyorsa). Sınır bilinmiyorsa liste olduğu gibi döner.
 */
export function withinBusiness(list: string[], open: string | null | undefined, close: string | null | undefined, edge: 'open' | 'close'): string[] {
  const lo = open?.slice(0, 5);
  const hi = close?.slice(0, 5);
  let out = list;
  if (lo) out = out.filter((t) => t >= lo);
  if (hi) out = out.filter((t) => t <= hi);
  const own = edge === 'open' ? lo : hi;
  if (own && !out.includes(own)) out = [...out, own];
  return [...out].sort();
}
