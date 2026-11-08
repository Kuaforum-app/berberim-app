import { useCallback, useState } from 'react';

import { ApiError } from '../core/api/client';
import { errorMessage } from '../core/error';
import { notify } from '../core/dialog';
import { useBadge } from '../context/BadgeContext';

/** Bir işlemi (kaydet/onayla/sil) çalıştırır; yüklenme durumunu tutar, hatayı kullanıcıya gösterir. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const { bump } = useBadge();

  const run = useCallback(async <T,>(fn: () => Promise<T>, errorTitle = 'İşlem tamamlanamadı'): Promise<T | undefined> => {
    setBusy(true);
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        // Kayıt bu arada değişti (ör. sahip randevuyu başka personele aktardı, müşteri iptal etti):
        // hata göstermek yerine ekranı güncelle.
        bump();
        const appointment = /randevu/i.test(e.message);
        notify(
          'Bu kayıt artık güncel değil',
          appointment
            ? 'Bu randevu başka personele aktarılmış ya da iptal edilmiş olabilir. Liste yenilendi.'
            : `${errorMessage(e)} Ekran yenilendi.`,
        );
      } else {
        notify(errorTitle, errorMessage(e));
      }
      return undefined;
    } finally {
      setBusy(false);
    }
  }, [bump]);

  return { busy, run };
}
