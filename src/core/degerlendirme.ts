import type { ReviewItem } from '../models/types';

export type ReviewFilter = 'ALL' | 'UNREPLIED' | 'LOW';

const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

/** Ortalama puanı Türkçe biçimde döndürür: 4.85 -> "4,9", null -> "—". */
export function formatRating(avg: number | null | undefined): string {
  if (avg == null || !Number.isFinite(avg) || avg <= 0) return '—';
  return avg.toFixed(1).replace('.', ',');
}

/** Tek yıldız diliminin yüzdesini 0..100 arası tam sayı olarak hesaplar. */
export function distributionPercent(count: number, total: number): number {
  if (!Number.isFinite(count) || !Number.isFinite(total) || total <= 0 || count <= 0) return 0;
  return Math.min(100, Math.round((count / total) * 100));
}

/** ISO tarih-saat string'ini okunur göreli ya da kısa Türkçe tarihe çevirir. */
export function formatReviewDate(iso: string, now: Date = new Date()): string {
  if (!iso || iso.length < 10) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return '';
  const target = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86_400_000);
  if (diffDays === 0) return 'Bugün';
  if (diffDays === 1) return 'Dün';
  if (diffDays > 1 && diffDays < 7) return `${diffDays} gün önce`;
  return `${d} ${MONTHS_TR[m - 1] ?? ''} ${y}`.trim();
}

/** Değerlendirmeleri seçili sekmeye göre süzer. */
export function filterReviews(reviews: ReviewItem[], filter: ReviewFilter): ReviewItem[] {
  if (filter === 'UNREPLIED') return reviews.filter((r) => !r.ownerReply || !r.ownerReply.trim());
  if (filter === 'LOW') return reviews.filter((r) => r.rating <= 3);
  return reviews;
}

/** Üst filtre çipleri için adet özetleri. */
export function reviewCounts(reviews: ReviewItem[]): { all: number; unreplied: number; low: number } {
  let unreplied = 0;
  let low = 0;
  for (const r of reviews) {
    if (!r.ownerReply || !r.ownerReply.trim()) unreplied += 1;
    if (r.rating <= 3) low += 1;
  }
  return { all: reviews.length, unreplied, low };
}

/** Yanıt metnini temizler; boşsa null, 500 karakterden uzunsa kırpar. */
export function normalizeReply(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return trimmed.length > 500 ? trimmed.slice(0, 500).trim() : trimmed;
}
