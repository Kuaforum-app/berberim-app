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
