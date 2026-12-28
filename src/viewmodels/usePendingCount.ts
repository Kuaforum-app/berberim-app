import { useMemo } from 'react';

import { SHOW_PLANS } from '../core/config';
import { getPendingNotifications } from '../services/panelService';
import { useResource } from './useResource';

export function usePendingCount() {
  const resource = useResource(getPendingNotifications, []);
  const items = useMemo(() => {
    if (!resource.data) return [];
    return resource.data.filter((n) => SHOW_PLANS || n.type !== 'SUBSCRIPTION');
  }, [resource.data]);
  const count = items.length;
  return { count, items, silentReload: resource.silentReload };
}
