import { useCallback, useMemo, useState } from 'react';

import { errorMessage } from '../core/error';
import { SHOW_PLANS } from '../core/config';
import { toast } from '../core/toast';
import type { PanelNotification } from '../models/types';
import { getNotificationHistory, getPendingNotifications, HISTORY_PAGE } from '../services/panelService';
import { useResource } from './useResource';

/**
 * Bildirimler iki bölüm: üstte Bekleyen (son 7 gün, hâlâ iş bekleyen), altta Geçmiş (30 gün, sayfalı).
 * İş bitince satır sunucuda kendiliğinden Bekleyen'den Geçmiş'e geçer; silinmez.
 */
export function useNotifications() {
  const pending = useResource(getPendingNotifications, []);
  const history = useResource(() => getNotificationHistory(), []);
  /** "Daha eski" ile eklenen sayfalar (ilk sayfa history.data). */
  const [older, setOlder] = useState<PanelNotification[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const first = useMemo(() => history.data ?? [], [history.data]);
  const all = useMemo(() => [...first, ...older], [first, older]);
  const moreAvailable = hasMore && first.length >= HISTORY_PAGE;

  const loadMore = useCallback(async () => {
    const last = all[all.length - 1];
    if (!last || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await getNotificationHistory(last.createdAt);
      setOlder((o) => [...o, ...page]);
      if (page.length < HISTORY_PAGE) setHasMore(false);
    } catch (e) {
      toast(`Yüklenemedi: ${errorMessage(e)}`, 'information-circle');
    } finally {
      setLoadingMore(false);
    }
  }, [all, loadingMore]);

  const reset = () => {
    setOlder([]);
    setHasMore(true);
  };
  const refresh = async () => {
    reset();
    await Promise.all([pending.refresh(), history.refresh()]);
  };
  const reload = async () => {
    reset();
    await Promise.all([pending.reload(), history.reload()]);
  };
  const silentReload = useCallback(async () => {
    await Promise.all([pending.silentReload(), history.silentReload()]);
  }, [pending.silentReload, history.silentReload]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    pending: (pending.data ?? []).filter((n) => SHOW_PLANS || n.type !== 'SUBSCRIPTION'),
    history: all.filter((n) => SHOW_PLANS || n.type !== 'SUBSCRIPTION'),
    loading: (pending.loading && !pending.data) || (history.loading && !history.data),
    error: pending.error ?? history.error,
    hasData: !!pending.data || !!history.data,
    refreshing: pending.refreshing || history.refreshing,
    refresh,
    reload,
    silentReload,
    loadMore,
    moreAvailable,
    loadingMore,
  };
}
