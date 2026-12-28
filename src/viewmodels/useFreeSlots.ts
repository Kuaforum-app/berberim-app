import { useEffect, useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { todayIso } from '../core/format';
import * as panel from '../services/panelService';
import { useDayStrip } from './useDayStrip';
import { useFreeDays } from './useFreeDays';
import { useResource } from './useResource';

/** Boş saatler penceresi: seçili gün, süre ve personel için uygun saatler. */
export function useFreeSlots(initialStaffId: number | null) {
  const { isOwner, session } = useSession();
  const { getVersion } = useBadge();
  const version = getVersion('appointments');

  const staff = useResource(() => (isOwner ? panel.getStaff() : Promise.resolve([])), [isOwner], 'staff');

  const [staffId, setStaffId] = useState<number | null>(initialStaffId ?? session?.staffId ?? null);
  const [date, setDate] = useState(todayIso());
  const [duration, setDuration] = useState(30);

  const { days, canMore: canMoreDays, more: moreDays } = useDayStrip(date);
  const freeDays = useFreeDays(duration, staffId, days.length);
  const dayReason = freeDays.reasonOf;

  const [slots, setSlots] = useState<string[] | null>(null);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (staffId == null) {
      setSlots(null);
      setError(false);
      return;
    }
    let alive = true;
    setSlots(null);
    setError(false);
    panel
      .getFreeSlots(date, duration, isOwner ? staffId : undefined)
      .then((l) => {
        if (!alive) return;
        setSlots(l);
      })
      .catch(() => {
        if (!alive) return;
        setSlots([]);
        setError(true);
      });
    return () => {
      alive = false;
    };
  }, [date, duration, staffId, isOwner, version, reload]);

  return {
    isOwner,
    staff: staff.data ?? [],
    staffId,
    setStaffId,
    date,
    setDate,
    days,
    canMoreDays,
    moreDays,
    dayReason,
    duration,
    setDuration,
    slots,
    error,
    retry: () => setReload((n) => n + 1),
  };
}
