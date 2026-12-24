import { useCallback, useEffect, useMemo, useState } from 'react';

import { addDays, hm, shiftTime, todayIso } from '../core/format';
import * as panel from '../services/panelService';
import { useAction } from './useAction';
import { useBadge } from '../context/BadgeContext';
import { useFreeDays } from './useFreeDays';
import { useResource } from './useResource';
import { useSession } from '../context/SessionContext';
import { useWorkHours } from './useWorkHours';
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

/** Kapanış bilgisi okunamazsa eski davranış: 07:00–21:00 arası yarım saatlik dilimler. */
const VARSAYILAN_KAPANIS = '21:00';

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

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

  // Kapalı gün: Elle randevu ekle ile aynı kaynak (sunucunun gün durumu). "Tüm işletme" seçiliyken
  // işletmenin kapalı günleri kendi personel kaydımız üzerinden aynı şekilde gelir.
  const dayRef = staffId ?? session?.staffId ?? null;
  const freeDays = useFreeDays(30, dayRef, days.length);
  /** Günün kapanış saati (personel seçiliyse onun saati). Bilinmiyorsa eski davranış. */
  const workHours = useWorkHours(staffId);
  const kapanis = workHours.closeAt(date) ?? VARSAYILAN_KAPANIS;

  const saatler = useMemo(() => {
    let list = HOURS;
    if (date === todayIso()) {
      // Bugün: başlangıcı şimdiden önce olan yarım saat dilimleri gösterilmez.
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const next = Math.ceil(nowMin / 30) * 30;
      list = list.filter((t) => toMin(t) >= next);
    }
    // Mola kapanıştan sonra başlayamaz
    return list.filter((t) => t < kapanis);
  }, [date, kapanis]);

  useEffect(() => {
    if (saatler.length > 0 && !saatler.includes(from)) {
      setFrom(saatler[0]);
    }
  }, [saatler, from]);

  /** 'Gün sonuna kadar' = kapanış saati; uzun süreler kapanışa kırpılır. */
  const to = (() => {
    if (sure === null) return kapanis;
    const t = shiftTime(from, sure);
    return t > kapanis ? kapanis : t;
  })();

  const bitisler = useMemo(() => {
    const result: string[] = [];
    let current = shiftTime(from, 30);
    // shiftTime gün sınırında 23:59'da durur; kapanış 23:59 ise döngü kilitlenmesin.
    while (current <= kapanis && current > from) {
      result.push(current);
      const next = shiftTime(current, 30);
      if (next <= current) break;
      current = next;
    }
    return result;
  }, [from, kapanis]);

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
      notify('Süre çok uzun', `Seçilen süre gün sonunu (${hm(kapanis)}) aşıyor. Daha kısa bir süre seç.`);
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
      'Mola eklenemedi',
    );

    if (ok) {
      bump();
      setSonuc({ date, from, to });
      setStep('bitti');
    }
  }, [date, from, to, reason, staffId, run, bump, kapanis]);

  return {
    isOwner,
    staff: staffResource.data ?? [],
    staffId,
    setStaffId,
    days,
    date,
    setDate,
    /** Sunucunun o günkü durumu: kapalı gün soluk ve seçilemez gösterilir. */
    dayReason: freeDays.reasonOf,
    isDayClosed: freeDays.isClosed,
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
