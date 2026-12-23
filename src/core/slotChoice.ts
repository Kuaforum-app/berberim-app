/** Boş saat listesinden seçim (testi tests/slotChoice.test.ts). */

/**
 * Sunucudan gelen saat "09:00:00" (bazen tam tarih) biçiminde; startTime kurulurken yalnız "HH:mm"
 * kısmı kullanılmalı. Ham değer kullanılınca "...T09:00:00:00" çıkıyor ve sunucu "İstek biçimi
 * hatalı" diyordu. 23:59 olduğu gibi kalır (hm() onu 24:00 yapar, burada kullanılamaz).
 */
export function timePart(value: string): string {
  return (value.includes('T') ? value.split('T')[1] : value).slice(0, 5);
}

/** İstenen saat ("HH:mm") listede varsa o, yoksa elle yazılan saat; istek yoksa ilk boş saat. */
export function chooseTime(list: string[], wanted: string | null): { slot: string | null; customTime: string | null } {
  if (wanted === null) {
    return { slot: list[0] ?? null, customTime: null };
  }
  const match = list.find((t) => timePart(t) === wanted);
  if (match !== undefined) {
    return { slot: match, customTime: null };
  }
  return { slot: null, customTime: wanted };
}
