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
