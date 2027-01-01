import { useEffect, useState } from 'react';

import { planOf, type PlanLimits } from '../core/plan';
import type { StaffProfile } from '../models/types';
import { getMyProfile } from '../services/panelService';

// Paket ve işletme özeti uygulama açıkken nadiren değişir: tek istek, bütün ekranlar paylaşır.
let cached: Promise<StaffProfile['business']> | null = null;

/** İşletme özetini (paket + konum + hatırlatma notu) önbelleğe alarak döndürür. */
export function loadBusinessSummary(): Promise<StaffProfile['business']> {
  if (!cached) {
    cached = getMyProfile()
      .then((p) => p.business)
      .catch((e) => {
        cached = null;
        throw e;
      });
  }
  return cached;
}

/** Hesap değişince, profil kaydedilince ya da paket yükseltilince yeniden okunsun. */
export function resetPlanCache() {
  cached = null;
}

/** İşletmenin paketi ve sınırları. Yüklenene kadar (ya da hata olursa) kilit gösterilmez; backend sınırı yine uygular. */
export function usePlan(): PlanLimits & { ready: boolean } {
  const [limits, setLimits] = useState<PlanLimits | null>(null);
  useEffect(() => {
    let alive = true;
    loadBusinessSummary().then((b) => alive && setLimits(planOf(b)), () => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return { ...planOf(limits), ready: limits != null };
}
