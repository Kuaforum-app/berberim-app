import { useMemo, useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { notify } from '../core/dialog';
import { addDays, todayIso } from '../core/format';
import * as panel from '../services/panelService';
import { useAction } from './useAction';
import { useResource } from './useResource';

export function useBlockTime(initialDate?: string, onDone?: () => void) {
  const { isOwner, session } = useSession();
  const { bump } = useBadge();
  const { busy, run } = useAction();
  const staff = useResource(() => (isOwner ? panel.getStaff() : Promise.resolve([])), [isOwner], 'staff');

  const [staffId, setStaffId] = useState<number | null>(isOwner ? null : (session?.staffId ?? null));
  const [date, setDate] = useState(initialDate && initialDate >= todayIso() ? initialDate : todayIso());
  const [from, setFrom] = useState('12:00');
  const [to, setTo] = useState('13:00');
  const [reason, setReason] = useState('');
  const days = useMemo(() => Array.from({ length: 30 }, (_, i) => addDays(todayIso(), i)), []);

  const changeFrom = (t: string) => {
    setFrom(t);
    if (to <= t) {
      const [h, m] = t.split(':').map(Number);
      const mins = Math.min(h * 60 + m + 60, 21 * 60);
      setTo(`${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`);
    }
  };

  async function submit() {
    if (to <= from) return notify('Saat aralığı', 'Bitiş saati başlangıçtan sonra olmalı.');
    const ok = await run(
      () => panel.createBlock({ staffId, startTime: `${date}T${from}:00`, endTime: `${date}T${to}:00`, reason: reason.trim() || null }),
      'Saatler kapatılamadı',
    );
    if (ok) {
      bump();
      onDone?.();
    }
  }

  return { isOwner, busy, staff: staff.data ?? [], staffId, setStaffId, days, date, setDate, from, setFrom: changeFrom, to, setTo, reason, setReason, submit };
}
