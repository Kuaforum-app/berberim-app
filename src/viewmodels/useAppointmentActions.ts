import { useCallback, useEffect, useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { confirm, notify } from '../core/dialog';
import { addDays, todayIso } from '../core/format';
import type { Appointment, AppointmentStatus } from '../models/types';
import { openWhatsapp, rescheduleMessage, whatsappUrl } from '../core/whatsapp';
import * as panel from '../services/panelService';
import { useAction } from './useAction';

/** Onaylı bir randevu için durum değiştirme (tamamlandı/gelmedi/iptal) ve başka saate taşıma. */
export function useAppointmentActions() {
  const { bump } = useBadge();
  const { session } = useSession();
  const { busy, run } = useAction();
  const [selected, setSelected] = useState<Appointment | null>(null);

  const [moving, setMoving] = useState<Appointment | null>(null);
  const [moveDate, setMoveDate] = useState(todayIso());
  const [slots, setSlots] = useState<string[] | null>(null);
  const [slot, setSlot] = useState<string | null>(null);

  const setStatus = useCallback(
    async (a: Appointment, status: AppointmentStatus) => {
      if (status === 'CANCELED' && !(await confirm('Randevu iptal edilsin mi?', `${a.customerName} için randevu iptal edilir.`, 'İptal et', true))) return;
      const ok = await run(() => panel.setAppointmentStatus(a.id, status));
      if (ok) {
        setSelected(null);
        bump();
      }
    },
    [run, bump],
  );

  const startMove = useCallback((a: Appointment) => {
    setSelected(null);
    setMoving(a);
    setMoveDate(a.startTime.slice(0, 10) >= todayIso() ? a.startTime.slice(0, 10) : todayIso());
    setSlot(null);
  }, []);

  useEffect(() => {
    if (!moving) return;
    let alive = true;
    setSlots(null);
    setSlot(null);
    panel
      .getFreeSlots(moveDate, moving.durationMinutes, moving.staffId)
      .then((l) => alive && setSlots(l))
      .catch(() => alive && setSlots([]));
    return () => {
      alive = false;
    };
  }, [moving, moveDate]);

  const confirmMove = useCallback(async () => {
    if (!moving || !slot) return;
    const newStart = `${moveDate}T${slot.slice(0, 5)}:00`;
    const ok = await run(() => panel.rescheduleAppointment(moving.id, newStart, moving.staffId), 'Taşınamadı');
    if (ok) {
      const a = moving;
      setMoving(null);
      bump();
      // Müşteriye otomatik mesaj yok (SMS kaldırıldı): yeni saati WhatsApp'tan hazır metinle bildir.
      const text = rescheduleMessage(a.customerName, session?.businessName, newStart);
      if (whatsappUrl(a.customerPhone, text) && (await confirm('Müşteriye haber ver', 'Yeni saat mesajı WhatsApp’ta hazır; sadece Gönder’e bas.', 'WhatsApp’ı aç'))) {
        if (!(await openWhatsapp(a.customerPhone, text))) notify('WhatsApp açılamadı', 'Telefonda WhatsApp kurulu mu kontrol et.');
      }
    }
  }, [moving, slot, moveDate, run, bump, session?.businessName]);

  return {
    busy,
    selected,
    select: setSelected,
    setStatus,
    moving,
    /** Hatırlatma işaretlendi: açık pencere ve listeler yeni alanı görsün. */
    onReminded: (updated: Appointment) => {
      setSelected((cur) => (cur && cur.id === updated.id ? updated : cur));
      bump();
    },
    moveDate,
    setMoveDate,
    moveDays: Array.from({ length: 10 }, (_, i) => addDays(todayIso(), i)),
    slots,
    slot,
    setSlot,
    startMove,
    cancelMove: () => setMoving(null),
    confirmMove,
  };
}
