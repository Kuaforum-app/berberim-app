import { useEffect, useState } from 'react';

import { planOf, type PlanLimits } from '../core/plan';
import { getMyProfile } from '../services/panelService';

// Paket uygulama açıkken nadiren değişir: tek istek, bütün ekranlar paylaşır.
let cached: Promise<PlanLimits> | null = null;

function load(): Promise<PlanLimits> {
  if (!cached) {
    cached = getMyProfile()
      .then((p) => planOf(p.business))
      .catch((e) => {
        cached = null;
        throw e;
      });
  }
  return cached;
}

/** Hesap değişince ya da paket yükseltilince yeniden okunsun. */
export function resetPlanCache() {
  cached = null;
}

/** İşletmenin paketi ve sınırları. Yüklenene kadar (ya da hata olursa) kilit gösterilmez; backend sınırı yine uygular. */
export function usePlan(): PlanLimits & { ready: boolean } {
  const [limits, setLimits] = useState<PlanLimits | null>(null);
  useEffect(() => {
    let alive = true;
    load().then((l) => alive && setLimits(l), () => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return { ...planOf(limits), ready: limits != null };
}
