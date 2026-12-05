import { useEffect } from 'react';

import { useBadge } from '../context/BadgeContext';
import { addDays, todayIso } from '../core/format';
import * as panel from '../services/panelService';
import { useResource } from './useResource';

/** Onay bekleyen istekler (bugünden itibaren 60 gün = müşterinin istek gönderebildiği en uzak gün; backend en fazla 62 gün verir), en yakın tarih üstte. */
export function useRequests() {
  const { setPending } = useBadge();
  const res = useResource(async () => {
    const from = todayIso();
    const list = await panel.getAppointments(from, addDays(from, 60));
    return list.filter((a) => a.status === 'PENDING' && !a.proposedStartTime).sort((x, y) => x.startTime.localeCompare(y.startTime));
  });
  useEffect(() => {
    if (res.data) setPending(res.data.length);
  }, [res.data, setPending]);
  return res;
}
