import { useCallback } from 'react';

import { useSession } from '../context/SessionContext';
import * as owner from '../services/ownerService';
import { useResource } from './useResource';

export interface ProfileGap {
  key: 'logo' | 'bio' | 'price' | 'media';
  label: string;
}

/**
 * Bugün'deki "Profilin %X hazır" satırı: müşterinin gördüğü sayfada eksik kalanları sayar
 * (logo, hakkında yazısı, fiyatı girilmemiş hizmet, en az bir fotoğraf/video).
 * Yalnız sahip görür; kurulum kartı varken ve sahip kapattıysa (hesapta tutulur) görünmez.
 */
export function useProfileHint() {
  const { session, isOwner, patchSession } = useSession();
  const active = isOwner && session?.setupCompleted === true && session.profileHintDismissed !== true;

  const res = useResource<ProfileGap[]>(
    async () => {
      if (!active) return [];
      const [b, services] = await Promise.all([owner.getBusiness(), owner.getAllServices()]);
      const gaps: ProfileGap[] = [];
      if (!b.avatarUrl) gaps.push({ key: 'logo', label: 'logo' });
      if (!b.bio?.trim()) gaps.push({ key: 'bio', label: 'hakkında yazısı' });
      if (services.some((x) => x.active && !x.price)) gaps.push({ key: 'price', label: 'fiyatsız hizmet' });
      if (b.galleryImages.length + b.videos.length === 0) gaps.push({ key: 'media', label: 'fotoğraf' });
      return gaps;
    },
    [active, session?.businessId],
    'profile',
  );

  const dismiss = useCallback(() => {
    // Hemen kalksın; sunucuya yazılamazsa da bu oturumda geri gelmesin (açılışta refresh düzeltir)
    patchSession({ profileHintDismissed: true });
    owner.dismissProfileHint().catch(() => undefined);
  }, [patchSession]);

  const gaps = active ? (res.data ?? []) : [];
  const total = 4;
  return { visible: gaps.length > 0, gaps, total, percent: Math.round(((total - gaps.length) / total) * 100), dismiss, silentReload: res.silentReload };
}
