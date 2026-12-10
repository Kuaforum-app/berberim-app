/** Abonelik paketi: BASLANGIC (2 personel, video/istatistik/ses yok) ya da PRO (sınırsız). Fiyat burada tutulmaz. */
export type PlanName = 'BASLANGIC' | 'PRO';

export interface PlanLimits {
  plan: PlanName;
  /** null = sınırsız. */
  maxStaff: number | null;
  videoAllowed: boolean;
  statsAllowed: boolean;
  voiceAllowed: boolean;
}

/** Sunucu alanları göndermezse (eski sunucu) hiçbir şey kilitlenmez; asıl sınırı backend uygular. */
export function planOf(b: Partial<PlanLimits> | null | undefined): PlanLimits {
  return {
    plan: b?.plan ?? 'PRO',
    maxStaff: b?.maxStaff ?? null,
    videoAllowed: b?.videoAllowed ?? true,
    statsAllowed: b?.statsAllowed ?? true,
    voiceAllowed: b?.voiceAllowed ?? true,
  };
}

/** Aktif personel sayısı sınıra ulaştı mı (sahip dahil). */
export function staffLimitReached(limits: PlanLimits, activeCount: number): boolean {
  return limits.maxStaff != null && activeCount >= limits.maxStaff;
}

export const UPGRADE_TEXT = 'Bu özellik Pro pakette. Paketini yükseltmek için bizimle iletişime geç: destek@hadibakima.com';
