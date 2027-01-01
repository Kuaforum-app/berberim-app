import { displayPhone, isValidPhoneValue } from './phone.ts';
import type { AppointmentStatus } from '../models/types';

/** Tarih, saat, para ve durum biçimlendirme yardımcıları (Intl'e bağımlı değil). */

const pad = (n: number) => String(n).padStart(2, '0');
const DAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const DAY_LONG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTH_LONG = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** Backend günleri: 1=Pazartesi ... 7=Pazar */
export const WEEKDAYS: { value: number; short: string; long: string }[] = [
  { value: 1, short: 'Pzt', long: 'Pazartesi' },
  { value: 2, short: 'Sal', long: 'Salı' },
  { value: 3, short: 'Çar', long: 'Çarşamba' },
  { value: 4, short: 'Per', long: 'Perşembe' },
  { value: 5, short: 'Cum', long: 'Cuma' },
  { value: 6, short: 'Cmt', long: 'Cumartesi' },
  { value: 7, short: 'Paz', long: 'Pazar' },
];

/** Date -> "2026-11-05" (yerel saat) */
export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

/** "2026-11-05" -> Date (yerel, saat dilimi kayması olmadan) */
export function parseDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, n: number): string {
  const d = parseDate(iso);
  d.setDate(d.getDate() + n);
  return toIsoDate(d);
}

/** "09:00:00" -> "09:00"; "2026-11-05T14:30:00" -> "14:30" */
export function hm(value: string): string {
  const t = (value.includes('T') ? value.split('T')[1] : value).slice(0, 5);
  // Gece yarısına kadar açık: 23:59 olarak saklanır, 24:00 gösterilir
  return t === '23:59' ? '24:00' : t;
}

/** "HH:mm" +- dakika (gün sınırında durur) */
export function shiftTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = Math.min(23 * 60 + 59, Math.max(0, h * 60 + m + minutes));
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export function dayShort(iso: string): string {
  return DAY_SHORT[parseDate(iso).getDay()];
}

export function dayNumber(iso: string): number {
  return parseDate(iso).getDate();
}

/** "5 Kasım Perşembe" */
export function dayLong(iso: string): string {
  const d = parseDate(iso);
  return `${d.getDate()} ${MONTH_LONG[d.getMonth()]} ${DAY_LONG[d.getDay()]}`;
}

/** Bugün / Yarın / "5 Kasım Perşembe" */
export function relativeDay(iso: string): string {
  const today = todayIso();
  if (iso === today) return 'Bugün';
  if (iso === addDays(today, 1)) return 'Yarın';
  return dayLong(iso);
}

/** 300 -> "300 ₺"; 1250.5 -> "1.250,50 ₺" */
export function money(n: number | null | undefined): string {
  const v = Number(n ?? 0);
  const [int, dec] = v.toFixed(2).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${grouped}${dec === '00' ? '' : ',' + dec} ₺`;
}

export function minutesText(min: number | null | undefined): string {
  if (!min || min <= 0) return '';
  if (min < 60) return `${min} dk`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} sa` : `${h} sa ${m} dk`;
}

/** "5321112233" -> "0532 111 22 33" */
export function phoneText(p: string | null | undefined): string {
  return displayPhone(p);
}

/** Cep telefonu geçerli mi (TR ya da ülke kodlu yabancı numara). */
export function isValidPhone(raw: string): boolean {
  return isValidPhoneValue(raw);
}

/** Hizmetlerin tahmini süreleri toplamı; 30'un katına yukarı yuvarlanır (en az 30). */
export function suggestDuration(estimates: (number | null | undefined)[]): number {
  const sum = estimates.reduce<number>((a, b) => a + (b ?? 0), 0);
  return Math.max(30, Math.ceil(sum / 30) * 30);
}

/**
 * Adresi müşteri sayfasında düzgün görünecek hale getirir: fazla boşluk silinir, küçük harfle başlayan
 * her kelimenin ilk harfi büyür ("tecde malatya" → "Tecde Malatya"). Büyük harfli kelimelere dokunulmaz.
 * Aynı kural web'de core/types.ts tidyAddress'te var (eski kayıtlar gösterilirken).
 */
export function tidyAddress(s: string): string {
  return s
    .replace(/[ \t]+/g, ' ')
    .trim()
    .replace(/(^|[\s/(,.-])([a-zçğıöşü])/g, (_, sep: string, ch: string) => sep + ch.toLocaleUpperCase('tr-TR'));
}

/**
 * Takvimde/Bugün'de bloklanmış zamanın etiketi: neden yazılmışsa "Mola · {neden}", yoksa "Mola".
 * Erken mesai bitişi mola değildir: kendi adıyla görünür.
 */
export function blockLabel(reason?: string | null): string {
  const r = (reason ?? '').trim();
  if (!r) return 'Mola';
  return r === 'Erken mesai bitişi' ? 'Mesai bitişi' : `Mola · ${r}`;
}

/**
 * İşi biten randevunun satır öneki. Takvim (DayGrid) ve Bugün aynı durumu aynı sözcükle gösterir:
 * gelmeyen müşteri "Gelmedi · ", tamamlanan iş "Tamamlandı · " önekiyle başlar.
 */
export function statusPrefix(status: AppointmentStatus): string {
  if (status === 'NO_SHOW') return 'Gelmedi · ';
  // Tamamlanan önek almaz: yeşil çizgi ve soluk yazı yeterli, 7 kez 'Tamamlandı' gürültü (5 Ara).
  return '';
}
