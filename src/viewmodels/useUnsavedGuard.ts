import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useRef } from 'react';

import { confirm } from '../core/dialog';

/**
 * Form değişti mi: ilk dolan değer "temiz" kabul edilir; `markClean` kaydettikten sonra çağrılır.
 * Karşılaştırma JSON ile (formlar küçük, düz nesneler). Ref okur: kaydedip hemen geri dönülürse
 * ekran yeniden çizilmeden de doğru cevap verir.
 */
export function useDirty(value: unknown) {
  const cur = value == null ? null : JSON.stringify(value);
  const curRef = useRef<string | null>(null);
  const baseRef = useRef<string | null>(null);
  useEffect(() => {
    curRef.current = cur;
    if (baseRef.current === null && cur !== null) baseRef.current = cur;
  });
  const markClean = useCallback(() => {
    baseRef.current = curRef.current;
  }, []);
  const isDirty = useCallback(() => baseRef.current !== null && curRef.current !== baseRef.current, []);
  return { isDirty, markClean };
}

/** Kaydedilmemiş değişiklik varken geri tuşu / geri hareketi önce sorar. */
export function useUnsavedGuard(isDirty: () => boolean) {
  const nav = useNavigation();
  // "Kaydetmeden çık" seçilince aynı geri hareketi yeniden gönderilir; o sırada tekrar sorma
  // (yoksa soru döngüye giriyor, ekrandan çıkılamıyordu).
  const leavingRef = useRef(false);
  useEffect(
    () =>
      nav.addListener('beforeRemove', (e) => {
        if (leavingRef.current || !isDirty()) return;
        e.preventDefault();
        void confirm('Kaydedilmedi', 'Yaptığın değişiklikler kaydedilmedi. Çıkarsan kaybolacak.', 'Kaydetmeden çık', true).then((ok) => {
          if (!ok) return;
          leavingRef.current = true;
          nav.dispatch(e.data.action);
        });
      }),
    [nav, isDirty],
  );
}
