import { useCallback, useEffect, useMemo, useState } from 'react';

import { addDays, shiftTime, todayIso } from '../core/format';
import * as panel from '../services/panelService';
import { useAction } from './useAction';
import { useBadge } from '../context/BadgeContext';
import { useResource } from './useResource';
import { useSession } from '../context/SessionContext';
import type { StaffBrief } from '../models/types';
import { notify } from '../core/dialog';

export type BlockStep = 'gun' | 'saat' | 'sure' | 'bitti';

export const SURELER: { dk: number | null; label: string }[] = [
  { dk: 30, label: '30 dk' },
  { dk: 60, label: '1 saat' },
  { dk: 120, label: '2 saat' },
  { dk: 180, label: '3 saat' },
  { dk: 240, label: '4 saat' },
  { dk: null, label: 'Gün sonuna kadar' },
];

const HOURS = Array.from({ length: 28 }, (_, i) => {
  const m = 7 * 60 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
});

interface BlockResult {
  date: string;
  from: string;
  to: string;
}

export function useBlockTime(initialDate?: string, onDone?: () => void) {
  const { isOwner, session } = useSession();
  const { bump } = useBadge();
  const { busy, run } = useAction();

  const staffResource = useResource<StaffBrief[]>(
    () => (isOwner ? panel.getStaff() : Promise.resolve([])),
    [isOwner],
    'staff',
  );

  const [step, setStep] = useState<BlockStep>('gun');
  const [date, setDate] = useState<string>(
    initialDate && initialDate >= todayIso() ? initialDate : todayIso(),
  );
  const [from, setFrom] = useState<string>('12:00');
  const [sure, setSure] = useState<number | null>(60);
  const [reason, setReason] = useState<string>('');
  const [sonuc, setSonuc] = useState<BlockResult | null>(null);
  const [staffId, setStaffId] = useState<number | null>(isOwner ? null : (session?.staffId ?? null));

  const days = useMemo(() => Array.from({ length: 30 }, (_, i) => addDays(todayIso(), i)), []);

  const saatler = useMemo(() => {
    if (date !== todayIso()) return HOURS;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const dilim = now.getMinutes() < 30 ? `${hh}:00` : `${hh}:30`;
    return HOURS.filter((t) => t >= dilim);
  }, [date]);

  useEffect(() => {
    if (saatler.length > 0 && !saatler.includes(from)) {
      setFrom(saatler[0]);
    }
  }, [saatler]);

  const to = (() => {
    if (sure === null) return '21:00';
    const t = shiftTime(from, sure);
    return t > '21:00' ? '21:00' : t;
  })();

  const bitisler = useMemo(() => {
    const result: string[] = [];
    let current = shiftTime(from, 30);
    while (current <= '21:00') {
      result.push(current);
      current = shiftTime(current, 30);
    }
    return result;
  }, [from]);

  const setBitis = useCallback((t: string) => {
    const [fh, fm] = from.split(':').map(Number);
    const [th, tm] = t.split(':').map(Number);
    const fark = (th * 60 + tm) - (fh * 60 + fm);
    if (fark > 0) setSure(fark);
  }, [from]);

  const ileri = useCallback(() => {
    if (step === 'gun') setStep('saat');
    else if (step === 'saat') setStep('sure');
  }, [step]);

  const geri = useCallback(() => {
    if (step === 'saat') setStep('gun');
    else if (step === 'sure') setStep('saat');
  }, [step]);

  const yeniden = useCallback(() => {
    setSonuc(null);
    setReason('');
    setStep('gun');
  }, []);

  const submit = useCallback(async () => {
    if (to <= from) {
      notify('Süre çok uzun', 'Seçilen süre gün sonunu (21:00) aşıyor. Lütfen daha kısa bir süre seçin.');
      return;
    }

    const ok = await run(
      () =>
        panel.createBlock({
          staffId,
          startTime: `${date}T${from}:00`,
          endTime: `${date}T${to}:00`,
          reason: reason.trim() || null,
        }),
      'Saatler kapatılamadı',
    );

    if (ok) {
      bump();
      setSonuc({ date, from, to });
      setStep('bitti');
    }
  }, [date, from, to, reason, staffId, run, bump]);

  return {
    isOwner,
    staff: staffResource.data ?? [],
    staffId,
    setStaffId,
    days,
    date,
    setDate,
    from,
    setFrom,
    to,
    sure,
    setSure,
    reason,
    setReason,
    step,
    ileri,
    geri,
    yeniden,
    submit,
    busy,
    sonuc,
    kapat: onDone,
    bitisler,
    setBitis,
    saatler,
  };
}
