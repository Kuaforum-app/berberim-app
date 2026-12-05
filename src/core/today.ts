/** Bugün ekranının saf hesapları (testi tests/today.test.ts). */
import type { Appointment } from '../models/types';

/** Boş aralık, "HH:mm". */
export interface Gap {
  start: string;
  end: string;
}

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const toHm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/**
 * Sunucunun boş başlangıç saatlerini ("HH:mm:ss", step dakika arayla) aralıklara birleştirir.
 * Başlangıcı nowMinutes'tan (gece yarısından dakika) önce olanlar atılır.
 */
export function mergeSlots(slots: string[], stepMinutes: number, nowMinutes: number): Gap[] {
  const mins = slots.map(toMin).filter((m) => m >= nowMinutes).sort((a, b) => a - b);
  const out: { s: number; e: number }[] = [];
  for (const m of mins) {
    const last = out[out.length - 1];
    if (last && m === last.e) last.e = m + stepMinutes;
    else if (!last || m > last.e) out.push({ s: m, e: m + stepMinutes });
  }
  return out.map((g) => ({ start: toHm(g.s), end: toHm(g.e) }));
}

export type NextInfo = { appt: Appointment; inProgress: boolean; minutes: number } | null;

/** Bugünün özeti: kaç randevu, ne kadarı tamamlandı, günün toplam cirosu. */
export interface TodayTotals {
  /** İptal/gelmedi/reddedilmiş dışındaki randevu sayısı. */
  count: number;
  /** Tamamlanan randevuların fiyat toplamı. */
  completed: number;
  /** Tamamlanan randevu sayısı. */
  completedCount: number;
  /** Tüm geçerli randevuların fiyat toplamı (beklenen ciro). */
  total: number;
  /** Gelmedi (NO_SHOW) randevu sayısı. Ciroya ve `count`'a girmez. */
  noShowCount: number;
  /**
   * Henüz sonuçlanmamış randevu sayısı ("kaç kaldı"). Gelmedi/iptal `count`'a girmediği için
   * ayrıca düşülmez; formül kısaca count - completedCount. Hiç eksiye düşmez.
   */
  remaining: number;
}

/**
 * Bugünün özet satırı için saf hesap. "0 ₺" yanılgısını bitirir: günün toplamı ile tamamlanan kısmı
 * ayrı ayrı verir. İptal, gelmedi ve reddedilen randevular sayılmaz (ciroya da girmez).
 */
export function todayTotals(list: Appointment[]): TodayTotals {
  const gecerli = list.filter((a) => a.status !== 'CANCELED' && a.status !== 'NO_SHOW' && a.status !== 'REJECTED');
  const price = (a: Appointment) => (Number.isFinite(a.totalPrice) ? a.totalPrice : 0);
  const completedCount = gecerli.filter((a) => a.status === 'COMPLETED').length;
  return {
    count: gecerli.length,
    completed: gecerli.filter((a) => a.status === 'COMPLETED').reduce((sum, a) => sum + price(a), 0),
    completedCount,
    total: gecerli.reduce((sum, a) => sum + price(a), 0),
    noShowCount: list.filter((a) => a.status === 'NO_SHOW').length,
    remaining: Math.max(0, gecerli.length - completedCount),
  };
}
/**
 * Sıradaki iş: bitişi gelmemiş ilk ONAYLI randevu (bekleyen istek sayılmaz).
 * staffId verilirse yalnız o personelin. minutes: başlamadıysa başlamaya, başladıysa bitişe kalan.
 */
export function pickNext(list: Appointment[], nowMs: number, staffId: number | null): NextInfo {
  const appt = list
    .filter((a) => a.status === 'CONFIRMED' && (staffId == null || a.staffId === staffId) && new Date(a.endTime).getTime() > nowMs)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];
  if (!appt) return null;
  const start = new Date(appt.startTime).getTime();
  const inProgress = start <= nowMs;
  const target = inProgress ? new Date(appt.endTime).getTime() : start;
  return { appt, inProgress, minutes: Math.ceil((target - nowMs) / 60000) };
}
