/** Abonelik paketi: BASLANGIC (2 personel, video var; istatistik/ses ve otomatik WhatsApp yok) ya da PRO (sınırsız). Fiyat burada tutulmaz. */
export type PlanName = 'BASLANGIC' | 'PRO';

export interface PlanLimits {
  plan: PlanName;
  /** null = sınırsız. */
  maxStaff: number | null;
  videoAllowed: boolean;
  statsAllowed: boolean;
  voiceAllowed: boolean;
  /** Otomatik WhatsApp onay ve hatırlatma (yalnız PRO, 18 Ara). */
  whatsappAllowed: boolean;
  /** HadiBakıma WhatsApp hattı açık mı; kapalıyken bu özellik hiç gösterilmez. */
  whatsappAvailable: boolean;
}

/** Sunucu alanları göndermezse (eski sunucu) hiçbir şey kilitlenmez; asıl sınırı backend uygular. */
export function planOf(b: Partial<PlanLimits> | null | undefined): PlanLimits {
  return {
    plan: b?.plan ?? 'PRO',
    maxStaff: b?.maxStaff ?? null,
    videoAllowed: b?.videoAllowed ?? true,
    statsAllowed: b?.statsAllowed ?? true,
    voiceAllowed: b?.voiceAllowed ?? true,
    whatsappAllowed: b?.whatsappAllowed ?? true,
    whatsappAvailable: b?.whatsappAvailable ?? false,
  };
}

/** Aktif personel sayısı sınıra ulaştı mı (sahip dahil). */
export function staffLimitReached(limits: PlanLimits, activeCount: number): boolean {
  return limits.maxStaff != null && activeCount >= limits.maxStaff;
}

export const UPGRADE_TEXT = 'Bu özellik Pro pakette.';

/**
 * Bugün ekranındaki "N gün kaldı / bugün bitiyor" yazısını hesaplar.
 * autoRenew true ise null döner (süre kendiliğinden uzayacak, uyarı gereksiz).
 * Bitiş günü dahil geçerli (son gün 0); deneme herkese, ücretli paketin son 14 günü yalnız sahibe.
 */
export function planNoteText(p: {
  showPlans: boolean;
  daysLeft: number | null;
  trial: boolean;
  isOwner: boolean;
  autoRenew?: boolean;
}): string | null {
  if (p.autoRenew) return null;
  if (!p.showPlans || p.daysLeft === null || p.daysLeft < 0) return null;
  if (p.trial) {
    return p.daysLeft === 0 ? 'Deneme süren bugün bitiyor.' : `Deneme süresi: ${p.daysLeft} gün kaldı.`;
  }
  if (p.isOwner && p.daysLeft <= 14) {
    return p.daysLeft === 0 ? 'Paketin bugün bitiyor.' : `Paketinin bitmesine ${p.daysLeft} gün kaldı.`;
  }
  return null;
}

/**
 * iPhone'da (showPlans false) paket olayı anlık bağlantıdan bildirim olarak gösterilmez (App Store 3.1.1).
 */
export function showsLiveNotice(type: string | undefined, showPlans: boolean): boolean {
  return showPlans || type !== 'SUBSCRIPTION';
}
