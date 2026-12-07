import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';

import { useSession } from '../context/SessionContext';
import { getFlag, setFlag, setupDoneKey, setupHiddenKey } from '../core/storage/prefs';
import * as owner from '../services/ownerService';
import { isPackage } from '../core/combo';
import { useResource } from './useResource';

export type SetupStepKey = 'info' | 'photos' | 'services' | 'packages' | 'media' | 'preview';

export interface SetupStep {
  key: SetupStepKey;
  title: string;
  done: boolean;
}

/**
 * Kurulum sihirbazının 6 adımı (sırayla): bilgiler, profil fotoğrafı, tek işlemler, paketler, gönderiler, önizleme. Durum gerçek veriden hesaplanır;
 * sihirbaz ilk eksik adımdan açılır, "Bugün"deki kart kalan adımı gösterir.
 */
export function useSetup() {
  const { session } = useSession();
  const businessId = session?.businessId ?? 0;

  const res = useResource<{ steps: SetupStep[] }>(async () => {
    const [b, services] = await Promise.all([owner.getBusiness(), owner.getAllServices()]);
    return {
      // Sihirbazdaki 6 adımın aynısı (SetupScreen STEPS); Bugün kartı "n/6" bunlardan sayar
      steps: [
        { key: 'info', title: 'İşletme bilgileri', done: !!b.address?.trim() && !!b.phoneNumber?.trim() },
        { key: 'photos', title: 'Profil fotoğrafı', done: !!b.avatarUrl },
        { key: 'services', title: 'Tek işlemler', done: services.some((x) => x.active && !isPackage(x)) },
        { key: 'packages', title: 'Paket işlemler', done: services.some((x) => x.active && isPackage(x)) },
        { key: 'media', title: 'Gönderiler', done: b.galleryImages.length + b.videos.length > 0 },
        // Son adım: profili gözden geçirip "Tamamla"; bitince kart zaten kalkar
        { key: 'preview', title: 'Profili gözden geçir', done: false },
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
