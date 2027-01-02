import { dayLong } from './format.ts';

export type CustomerSegment = 'GUCLU' | 'DUZENLI' | 'GECIKMIS' | 'RISKLI' | 'YENI';
export type SegmentTone = 'done' | 'brand' | 'warning' | 'danger' | 'neutral';

export interface SegmentMeta {
  label: string;
  tone: SegmentTone;
}

export function segmentMeta(segment: string | null | undefined): SegmentMeta {
  switch (segment) {
    case 'GUCLU':
      return { label: 'Güçlü', tone: 'done' };
    case 'DUZENLI':
      return { label: 'Düzenli', tone: 'brand' };
    case 'GECIKMIS':
      return { label: 'Gecikmiş', tone: 'warning' };
    case 'RISKLI':
      return { label: 'Riskli', tone: 'danger' };
    default:
      return { label: 'Yeni', tone: 'neutral' };
  }
}

export function visitIntervalText(avgIntervalDays: number | null | undefined): string | null {
  if (avgIntervalDays == null || avgIntervalDays <= 0) return null;
  return '~' + Math.round(avgIntervalDays) + ' günde bir';
}

export function overdueText(
  overdueDays: number | null | undefined,
  expectedNextVisitDate?: string | null,
): string | null {
  if (overdueDays == null) return null;
  if (overdueDays > 0) return overdueDays + ' gün gecikti';
  if (overdueDays === 0) return 'Bugün bekleniyor';
  if (overdueDays >= -7) return Math.abs(overdueDays) + ' gün içinde bekleniyor';
  if (expectedNextVisitDate) return 'Beklenen: ' + dayLong(expectedNextVisitDate);
  return null;
}

export function isCustomerOverdue(item: {
  overdueDays?: number | null;
  segment?: string | null;
}): boolean {
  return (item.overdueDays != null && item.overdueDays > 0) || item.segment === 'GECIKMIS';
}

export function customerWhatsappMessage(
  customerName: string,
  businessName: string | null | undefined,
): string {
  const ad = customerName.trim().split(/\s+/)[0] || '';
  const yer = businessName?.trim() ? businessName.trim() + ' olarak yazıyoruz. ' : '';
  return 'Merhaba ' + ad + ', ' + yer + 'Müsait olduğun bir gün için randevu oluşturmak istersen bize buradan yazabilirsin.';
}

/** Geciken müşteri için tek dokunuş WhatsApp geri çağırma mesajı (reklam/kampanya dili yok). */
export function overdueRecallMessage(
  customerName: string,
  businessName: string | null | undefined,
  bookingUrl?: string | null,
): string {
  const ad = customerName.trim().split(/\s+/)[0] || '';
  const yer = businessName?.trim() ? businessName.trim() + ' olarak ' : '';
  const link = bookingUrl?.trim();
  if (link) {
    return (
      'Merhaba ' +
      ad +
      ', ' +
      yer +
      'bir süredir görüşemedik. Müsait olduğun bir gün için buradan randevu seçebilir ya da bize yazabilirsin: ' +
      link
    );
  }
  return (
    'Merhaba ' +
    ad +
    ', ' +
    yer +
    'bir süredir görüşemedik. Müsait olduğun bir gün için randevu oluşturmak istersen bize buradan yazabilirsin.'
  );
}
