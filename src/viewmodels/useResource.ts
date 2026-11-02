import { useCallback, useEffect, useRef, useState } from 'react';

import { errorMessage } from '../core/error';
import { useBadge } from '../context/BadgeContext';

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
 * Bir veriyi yükleyen ortak kanca. `deps` değişince ve uygulamada bir değişiklik olunca (BadgeContext.version)
 * yeniden yükler. Eski isteğin cevabı yenisini ezmesin diye sıra numarası tutulur.
 */
export function useResource<T>(loader: () => Promise<T>, deps: unknown[] = []): Resource<T> {
  const { version } = useBadge();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const run = useCallback(async (silent: boolean) => {
    const my = ++seq.current;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const d = await loaderRef.current();
      if (my === seq.current) setData(d);
    } catch (e) {
      if (my === seq.current) setError(errorMessage(e));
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

  // Başka bir ekranda değişiklik yapıldığında sessizce tazele.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    void run(true);
  }, [version, run]);

  const reload = useCallback(() => run(false), [run]);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await run(true);
  }, [run]);

  const silentReload = useCallback(() => run(true), [run]);

  return { data, loading, refreshing, error, reload, silentReload, refresh, setData };
}
