import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';

import { useSession } from '../context/SessionContext';
import { getFlag, setFlag, setupDoneKey, setupHiddenKey } from '../core/storage/prefs';
import * as owner from '../services/ownerService';
import { useResource } from './useResource';

export type SetupStepKey = 'info' | 'services' | 'media';

export interface SetupStep {
  key: SetupStepKey;
  title: string;
  done: boolean;
}

/**
 * Kurulum sihirbazının adımları (sırayla): 1) işletme bilgileri + profil/kapak fotoğrafı, 2) hizmetler,
 * 3) paylaşmak istediği fotoğraf ve videolar, ardından önizleme. Durum gerçek veriden hesaplanır;
 * sihirbaz ilk eksik adımdan açılır, "Bugün"deki kart kalan adımı gösterir.
 */
export function useSetup() {
  const { session } = useSession();
  const businessId = session?.businessId ?? 0;

  const res = useResource<{ steps: SetupStep[] }>(async () => {
    const [b, services] = await Promise.all([owner.getBusiness(), owner.getAllServices()]);
    return {
      steps: [
        { key: 'info', title: 'İşletme bilgileri', done: !!b.address?.trim() && !!b.phoneNumber?.trim() && !!b.avatarUrl },
        { key: 'services', title: 'Hizmetler ve fiyatlar', done: services.some((x) => x.active) },
        { key: 'media', title: 'Fotoğraf ve videolar', done: b.galleryImages.length + b.videos.length > 0 },
      ],
    };
  }, [businessId], 'profile');

  useFocusEffect(
    useCallback(() => {
      void res.silentReload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [res.silentReload]),
  );

  const steps = res.data?.steps ?? [];
  const doneCount = steps.filter((x) => x.done).length;
  const complete = steps.length > 0 && doneCount === steps.length;
  const next = steps.find((x) => !x.done) ?? null;
  return { ...res, steps, doneCount, total: steps.length, complete, next };
}

/**
 * "Bugün" ekranındaki kurulum kartı gösterilmesin mi: sahip kurulumu önizlemede "Bitir" ile kapattıysa
 * ya da kartı "Gizle" dediyse. Ekrana her dönüşte yeniden okunur (Bitir'den sonra kart hemen kalkar).
 */
export function useSetupHidden() {
  const { session } = useSession();
  const id = session?.businessId ?? 0;
  const [hidden, setHidden] = useState<boolean | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([getFlag(setupHiddenKey(id)), getFlag(setupDoneKey(id))]).then(([h, d]) => alive && setHidden(h || d));
      return () => {
        alive = false;
      };
    }, [id]),
  );
  const hide = useCallback(() => {
    setHidden(true);
    void setFlag(setupHiddenKey(id));
  }, [id]);
  return { hidden, hide };
}
