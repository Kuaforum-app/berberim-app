import { useEffect, useMemo, useState } from 'react';

import { useSession } from '../context/SessionContext';
import { addDays, todayIso } from '../core/format';
import { buildGrid, type GridLayout } from '../core/calendarGrid';
import type { Appointment, TimeBlock } from '../models/types';
import * as panel from '../services/panelService';
import { useResource } from './useResource';

const SLOT_STEP = 30; // sunucunun boş saat adımı (app.slot-minutes)

export interface DayItem {
  kind: 'appointment' | 'block';
  start: string;
  appointment?: Appointment;
  block?: TimeBlock;
}

/** Takvim: seçili gün + 14 günlük şerit; randevular ve bloklanmış saatler birlikte sıralanır. */
export function useCalendar(initialDate?: string) {
  const { isOwner, session } = useSession();
  const [date, setDate] = useState(initialDate ?? todayIso());
  /** Şeridin ilk günü; oklarla haftalık kayar (geçmiş günler dahil). */
  const [stripStart, setStripStart] = useState(() => (initialDate && initialDate < todayIso() ? initialDate : todayIso()));

  // Bildirimden belirli bir güne gelindiğinde
  useEffect(() => {
    if (!initialDate) return;
    setDate(initialDate);
    setStripStart((st) => (initialDate < st || initialDate > addDays(st, 14) ? initialDate : st));
  }, [initialDate]);

  /** n hafta ileri/geri: şerit kayar, seçili gün şeridin ilk günü olur. */
  const shiftWeek = (n: number) => {
    const st = addDays(stripStart, 7 * n);
    setStripStart(st);
    setDate(st);
  };
  const goToday = () => {
    setStripStart(todayIso());
    setDate(todayIso());
  };

  const [staffId, setStaffId] = useState<number | null>(isOwner ? (session?.staffId ?? null) : null);

  // Dakikada bir yenilenen nowMs
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const res = useResource(
    async () => {
      const [appointments, blocks] = await Promise.all([
        panel.getAppointments(date, date, isOwner ? staffId : null),
        panel.getBlocks(date, date, isOwner ? staffId : null),
      ]);
      // İzgarada boşluklar da gösterilecekse (sahip kendi takvimini görüyorsa veya personel seçiliyse) boş slotları da çek
      const grid = !isOwner || staffId !== null;
      let slots: string[] = [];
      if (grid) {
        try {
          slots = await panel.getFreeSlots(date, SLOT_STEP, isOwner ? staffId : null);
        } catch {
          slots = [];
        }
      }
      return { appointments, blocks, slots };
    },
    [date, staffId, isOwner],
  );

  const strip = useMemo(() => Array.from({ length: 15 }, (_, i) => addDays(stripStart, i)), [stripStart]);

  const items = useMemo<DayItem[]>(() => {
    const d = res.data;
    if (!d) return [];
    const list: DayItem[] = [
      ...d.appointments.filter((a) => a.status !== 'CANCELED' && a.status !== 'REJECTED').map((a) => ({ kind: 'appointment' as const, start: a.startTime, appointment: a })),
      ...d.blocks.map((b) => ({ kind: 'block' as const, start: b.startTime, block: b })),
    ];
    return list.sort((x, y) => x.start.localeCompare(y.start));
  }, [res.data]);

  // nowMinutes hesapla
  const nowMinutes = useMemo(() => {
    const today = todayIso();
    if (date === today) {
      const now = new Date(nowMs);
      return now.getHours() * 60 + now.getMinutes();
    }
    if (date < today) return 1440;
    return -1;
  }, [date, nowMs]);

  // layout hesapla
  const layout = useMemo<GridLayout | null>(() => {
    const d = res.data;
    if (!d) return null;
    return buildGrid(d.appointments, d.blocks, d.slots, SLOT_STEP, Math.max(0, nowMinutes));
  }, [res.data, nowMinutes]);

  const grid = !isOwner || staffId !== null;

  return { ...res, date, setDate, shiftWeek, goToday, staffId, setStaffId, strip, items, layout, nowMinutes, grid };
}
