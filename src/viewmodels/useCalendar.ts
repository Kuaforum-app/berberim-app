import { useEffect, useMemo, useState } from 'react';

import { useSession } from '../context/SessionContext';
import { addDays, todayIso } from '../core/format';
import type { Appointment, TimeBlock } from '../models/types';
import * as panel from '../services/panelService';
import { useResource } from './useResource';

export interface DayItem {
  kind: 'appointment' | 'block';
  start: string;
  appointment?: Appointment;
  block?: TimeBlock;
}

/** Takvim: seçili gün + 14 günlük şerit; randevular ve bloklanmış saatler birlikte sıralanır. */
export function useCalendar(initialDate?: string) {
  const { isOwner } = useSession();
  const [date, setDate] = useState(initialDate ?? todayIso());

  // Bildirimden belirli bir güne gelindiğinde
  useEffect(() => {
    if (initialDate) setDate(initialDate);
  }, [initialDate]);
  const [staffId, setStaffId] = useState<number | null>(null); // OWNER için çalışan filtresi

  const res = useResource(
    async () => {
      const [appointments, blocks] = await Promise.all([panel.getAppointments(date, date, isOwner ? staffId : null), panel.getBlocks(date, date, isOwner ? staffId : null)]);
      return { appointments, blocks };
    },
    [date, staffId, isOwner],
  );

  const strip = useMemo(() => {
    const start = addDays(todayIso(), -1);
    return Array.from({ length: 15 }, (_, i) => addDays(start, i));
  }, []);

  const items = useMemo<DayItem[]>(() => {
    const d = res.data;
    if (!d) return [];
    const list: DayItem[] = [
      ...d.appointments.filter((a) => a.status !== 'CANCELED' && a.status !== 'REJECTED').map((a) => ({ kind: 'appointment' as const, start: a.startTime, appointment: a })),
      ...d.blocks.map((b) => ({ kind: 'block' as const, start: b.startTime, block: b })),
    ];
    return list.sort((x, y) => x.start.localeCompare(y.start));
  }, [res.data]);

  return { ...res, date, setDate, staffId, setStaffId, strip, items };
}
