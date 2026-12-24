import { useCallback, useEffect, useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { confirm, notify } from '../core/dialog';
import { todayIso } from '../core/format';
import type { Appointment, AppointmentStatus } from '../models/types';
import { openWhatsapp, proposalMessage, rescheduleMessage, whatsappUrl } from '../core/whatsapp';
import * as panel from '../services/panelService';
import { useAction } from './useAction';
import { useDayStrip } from './useDayStrip';
import { useFreeDays } from './useFreeDays';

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

  // Gün şeridindeki kapalı günler: Elle randevu ekle ile aynı kaynak (sunucunun gün durumu).
  const { days: moveDays, canMore: canMoreMoveDays, more: moreMoveDays } = useDayStrip(moveDate);
  const moveFreeDays = useFreeDays(moving?.durationMinutes ?? 30, moving?.staffId ?? null, moveDays.length);

  const confirmMove = useCallback(async () => {
    if (!moving || !slot) return;
    const newStart = `${moveDate}T${slot.slice(0, 5)}:00`;
    const updated = await run(() => panel.rescheduleAppointment(moving.id, newStart, moving.staffId), 'Taşınamadı');
    if (updated) {
      const a = moving;
      setMoving(null);
      setSelected((cur) => (cur && cur.id === updated.id ? updated : cur));
      bump();
      // Müşteriye otomatik mesaj yok (SMS kaldırıldı): yeni saati WhatsApp'tan hazır metinle bildir.
      if (updated.proposedStartTime) {
        // Öneri modu: müşteri onayı bekleniyor
        const text = proposalMessage(a.customerName, session?.businessName, a.startTime, updated.proposedStartTime, updated.manageUrl ?? a.manageUrl);
        if (whatsappUrl(a.customerPhone, text) && (await confirm('Müşteriye öneriyi gönder', 'Müşteri onaylayınca saat değişir. Mesaj WhatsApp’ta hazır; sadece Gönder’e bas.', 'WhatsApp’ı aç'))) {
          if (!(await openWhatsapp(a.customerPhone, text))) notify('WhatsApp açılamadı', 'Telefonda WhatsApp kurulu mu kontrol et.');
        }
      } else {
        // Doğrudan taşındı
        const text = rescheduleMessage(a.customerName, session?.businessName, newStart);
        if (whatsappUrl(a.customerPhone, text) && (await confirm('Müşteriye haber ver', 'Yeni saat mesajı WhatsApp’ta hazır; sadece Gönder’e bas.', 'WhatsApp’ı aç'))) {
          if (!(await openWhatsapp(a.customerPhone, text))) notify('WhatsApp açılamadı', 'Telefonda WhatsApp kurulu mu kontrol et.');
        }
      }
    }
  }, [moving, slot, moveDate, run, bump, session?.businessName]);

  const cancelProposal = useCallback(async (a: Appointment) => {
    const updated = await run(() => panel.cancelProposal(a.id), 'Öneri geri çekilemedi');
    if (updated) {
      setSelected(updated);
      bump();
    }
  }, [run, bump]);

  const resendProposal = useCallback(async (a: Appointment) => {
    if (!a.proposedStartTime) return;
    const text = proposalMessage(a.customerName, session?.businessName, a.startTime, a.proposedStartTime, a.manageUrl);
    if (!(await openWhatsapp(a.customerPhone, text))) notify('WhatsApp açılamadı', 'Telefonda WhatsApp kurulu mu kontrol et.');
  }, [session?.businessName]);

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
    moveDays,
    canMoreMoveDays,
    moreMoveDays,
    /** Gün şeridi: kapalı/dolu gün ve nedeni ("Saati değiştir" penceresi). */
    moveDayReason: moveFreeDays.reasonOf,
    slots,
    slot,
    setSlot,
    startMove,
    cancelMove: () => setMoving(null),
    confirmMove,
    cancelProposal,
    resendProposal,
  };
}

