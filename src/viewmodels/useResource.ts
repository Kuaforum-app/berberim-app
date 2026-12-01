import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';

import { errorMessage } from '../core/error';
import { toast } from '../core/toast';
import { useBadge, type BadgeScope } from '../context/BadgeContext';

export interface Resource<T> {
  data: T | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  reload: () => Promise<void>;
  /** Arka planda, yükleniyor göstergesi olmadan tazeler (ekrana dönünce). */
  silentReload: () => Promise<void>;
  /** Çekmek için sürükle-bırak yenilemesi. */
  refresh: () => Promise<void>;
  setData: (d: T | null) => void;
}

/**
 * Bir veriyi yükleyen ortak kanca. `deps` değişince ve uygulamada ilgili scope'ta bir değişiklik olunca
 * yeniden yükler. Eski isteğin cevabı yenisini ezmesin diye sıra numarası tutulur.
 *
 * ÖNEMLİ — yalnız GÖRÜNÜR sekme istek atar:
 * Alt sekmeler monte kalır. Bir onaydan sonra sadece ilgili scope'un versiyonu artınca,
 * o scope'u dinleyen sekme(ler) istek atar; diğer scope'lar etkilenmez.
 */
export function useResource<T>(loader: () => Promise<T>, deps: unknown[] = [], scope: BadgeScope = 'appointments'): Resource<T> {
  const { getVersion } = useBadge();
  const version = getVersion(scope);
  const focused = useIsFocused();
  // Odak durumunu effect bağımlılığına sokmadan okumak için (odak değişimi ayrıca yükleme tetiklemesin).
  const focusedRef = useRef(focused);
  focusedRef.current = focused;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  /** Sekme görünmezken gelen değişiklik: odaklanınca bir kez tazelenir. */
  const stale = useRef(false);

  const hasData = useRef(false);

  /** notify: kullanıcı kendisi yeniledi; veri ekrandayken hata sessiz kalmasın (ekranlar yalnız veri yokken hata gösterir). */
  const run = useCallback(async (silent: boolean, notify = false) => {
    const my = ++seq.current;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const d = await loaderRef.current();
      if (my === seq.current) {
        hasData.current = true;
        setData(d);
      }
    } catch (e) {
      if (my === seq.current) {
        setError(errorMessage(e));
        if (notify && hasData.current) toast(`Yenilenemedi: ${errorMessage(e)}`, 'information-circle');
      }
    } finally {
      if (my === seq.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void run(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps]);

  // Başka bir ekranda değişiklik yapıldığında (ilgili scope'ta): görünürsek hemen, değilsek sekmeye dönünce.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (focusedRef.current) {
      void run(true);
    } else {
      stale.current = true;
    }
  }, [version, run]);

  // Sekmeye dönüldüğünde bayat veriyi bir kez tazele.
  useFocusEffect(
    useCallback(() => {
      if (stale.current) {
        stale.current = false;
        void run(true);
      }
    }, [run]),
  );

  const reload = useCallback(() => run(false), [run]);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await run(true, true);
  }, [run]);

  const silentReload = useCallback(() => run(true), [run]);

  return { data, loading, refreshing, error, reload, silentReload, refresh, setData };
}
