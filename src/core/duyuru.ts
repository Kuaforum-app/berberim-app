import type {
  AnnouncementAudience,
  AnnouncementKind,
  AnnouncementRecipient,
} from '../models/types';

export interface AnnouncementKindMeta {
  key: AnnouncementKind;
  label: string;
  icon: 'calendar-outline' | 'time-outline' | 'sparkles-outline' | 'megaphone-outline';
}

export const ANNOUNCEMENT_KINDS: AnnouncementKindMeta[] = [
  { key: 'HOLIDAY', label: 'Tatil / Bayram', icon: 'calendar-outline' },
  { key: 'HOURS', label: 'Çalışma saati', icon: 'time-outline' },
  { key: 'CAMPAIGN', label: 'Yenilik / Duyuru', icon: 'sparkles-outline' },
  { key: 'GENERAL', label: 'Bilgilendirme', icon: 'megaphone-outline' },
];

export interface AnnouncementAudienceMeta {
  key: AnnouncementAudience;
  label: string;
  shortDesc: string;
}

export const ANNOUNCEMENT_AUDIENCES: AnnouncementAudienceMeta[] = [
  { key: 'ALL', label: 'Tüm müşteriler', shortDesc: 'Kayıtlı ve geçmiş tüm müşteriler' },
  { key: 'UPCOMING', label: 'Yaklaşan randevular', shortDesc: 'Önümüzdeki randevusu olanlar' },
  { key: 'OVERDUE', label: 'Gecikenler', shortDesc: 'Ziyaret aralığı geçen müşteriler' },
  { key: 'REGULAR', label: 'Düzenli müşteriler', shortDesc: 'En az 2 kez gelen sadık müşteriler' },
  { key: 'SHOWCASE_ONLY', label: 'Yalnız vitrin', shortDesc: 'Sadece işletme sayfasında görünsün' },
];

export interface AnnouncementTemplate {
  key: string;
  label: string;
  kind: AnnouncementKind;
  title: string;
  message: string;
  expiresInDays: number;
}

export const ANNOUNCEMENT_TEMPLATES: AnnouncementTemplate[] = [
  {
    key: 'bayram',
    label: 'Bayram / Tatil',
    kind: 'HOLIDAY',
    title: 'Bayram Çalışma Saatlerimiz',
    message:
      'Bayram tatili nedeniyle 1. ve 2. gün kapalıyız. Yoğunluk yaşanmaması için randevunuzu önceden oluşturabilirsiniz.',
    expiresInDays: 7,
  },
  {
    key: 'saat',
    label: 'Saat Değişikliği',
    kind: 'HOURS',
    title: 'Çalışma Saatlerimiz Güncellendi',
    message:
      'Bu hafta çalışma saatlerimizde kısa bir düzenleme yaptık. Güncel boş saatlerimizi randevu sayfamızdan görebilirsiniz.',
    expiresInDays: 7,
  },
  {
    key: 'yenilik',
    label: 'Yeni Hizmet',
    kind: 'CAMPAIGN',
    title: 'Yeni Hizmetlerimiz Eklendi',
    message:
      'Yeni bakım hizmetlerimizle hizmetinizdeyiz. Güncel hizmet listemizi ve müsait saatlerimizi aşağıdan inceleyebilirsiniz.',
    expiresInDays: 14,
  },
];

export const EXPIRY_OPTIONS: { days: number | null; label: string }[] = [
  { days: 3, label: '3 gün' },
  { days: 7, label: '7 gün' },
  { days: 14, label: '14 gün' },
  { days: 30, label: '30 gün' },
  { days: null, label: 'Süresiz' },
];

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

export function announcementKindMeta(kind: AnnouncementKind): AnnouncementKindMeta {
  return ANNOUNCEMENT_KINDS.find((k) => k.key === kind) ?? ANNOUNCEMENT_KINDS[3];
}

export function announcementAudienceLabel(audience: AnnouncementAudience): string {
  return ANNOUNCEMENT_AUDIENCES.find((a) => a.key === audience)?.label ?? 'Müşteriler';
}

/** ISO tarih string'ini kısa Türkçe tarihe çevirir ("2 Ocak 2027"). */
export function formatAnnouncementDate(iso: string | null | undefined): string {
  if (!iso || iso.length < 10) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return '';
  return `${d} ${MONTHS_TR[m - 1] ?? ''} ${y}`.trim();
}

export function isAnnouncementExpired(expiresAt: string | null | undefined, now: Date = new Date()): boolean {
  if (!expiresAt) return false;
  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() <= now.getTime();
}

/** Gönderim ilerlemesini 0..100 arası yüzde olarak döndürür (SENT + SKIPPED = tamamlanan). */
export function announcementProgressPercent(sent: number, skipped: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  const done = Math.max(0, sent) + Math.max(0, skipped);
  return Math.min(100, Math.round((done / total) * 100));
}

/** Sırada bekleyen ilk alıcıyı döndürür. */
export function nextPendingRecipient(recipients: AnnouncementRecipient[]): AnnouncementRecipient | null {
  return recipients.find((r) => r.status === 'PENDING') ?? null;
}

/** Müşteriye gönderilecek WhatsApp / paylaşım metnini kişiselleştirir. */
export function personalizeAnnouncementMessage(opts: {
  message: string;
  title?: string | null;
  customerName?: string | null;
  businessName?: string | null;
  bookingUrl?: string | null;
  includeLink?: boolean;
}): string {
  const rawMessage = opts.message.trim();
  const firstName = (opts.customerName ?? '').trim().split(/\s+/)[0] ?? '';

  let body: string;
  if (rawMessage.includes('{ad}')) {
    body = rawMessage.replace(/\{ad\}/g, firstName || 'Değerli müşterimiz');
  } else if (firstName) {
    body = `Merhaba ${firstName},\n${rawMessage}`;
  } else {
    body = rawMessage;
  }

  const lines: string[] = [];
  if (opts.title?.trim() && !firstName) {
    lines.push(`*${opts.title.trim()}*`);
  }
  lines.push(body);

  if (opts.includeLink && opts.bookingUrl?.trim()) {
    lines.push(`Online randevu: ${opts.bookingUrl.trim()}`);
  }
  if (opts.businessName?.trim()) {
    lines.push(`— ${opts.businessName.trim()}`);
  }
  return lines.join('\n\n');
}
