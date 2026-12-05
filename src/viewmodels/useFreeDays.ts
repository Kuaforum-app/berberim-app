import * as panel from '../services/panelService';
import type { DayAvailability } from '../models/types';
import { useResource } from './useResource';

/**
 * Gün şeridi bilgisi: hangi günler kapalı/dolu ve nedeni.
 *
 * <b>Neden tek yerde:</b> Elle randevu ekle, randevu detayındaki "Saati değiştir" ve "Mola ekle"
 * ekranlarının hepsi kapalı günü aynı kuralla göstermeli. Kaynak sunucunun kendi hesabı
 * (GET /api/panel/availability/days): işletmenin kapalı günleri + personelin izin günleri oradan gelir.
 * Ekranda ayrıca haftanın günü hesabı yapılmaz, bilgi kopyalanmaz.
 */
export function useFreeDays(durationMinutes: number, staffId: number | null, days = 14) {
  const res = useResource<DayAvailability[]>(
    () => (staffId == null ? Promise.resolve([]) : panel.getFreeDays(durationMinutes, staffId, days)),
    [durationMinutes, staffId, days],
  );

  const byDate = new Map<string, DayAvailability>();
  (res.data ?? []).forEach((d) => byDate.set(d.date, d));

  /** Gün listede yoksa undefined (henüz yüklenmedi). */
  const reasonOf = (date: string): DayAvailability['reason'] => byDate.get(date)?.reason ?? undefined;

  /** İşletme/personel o gün kapalı mı (sunucu "Kapalı" dedi mi). Bilinmiyorsa false. */
  const isClosed = (date: string): boolean => {
    const r = reasonOf(date);
    return r === 'CLOSED' || r === 'UNAVAILABLE';
  };

  return { list: res.data, reasonOf, isClosed };
}
