import { useCallback, useEffect, useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { confirm, notify } from '../core/dialog';
import { hm } from '../core/format';
import { approvalMessage, openWhatsapp, whatsappUrl } from '../core/whatsapp';
import type { Appointment, StaffBrief } from '../models/types';
import * as panel from '../services/panelService';
import { useAction } from './useAction';

/** Onay panelinde gösterilen personel seçeneği. */
export interface StaffOption {
  id: number;
  fullName: string;
  /** Bu saatte, seçilen süre boyunca boş mu (null = kontrol ediliyor) */
  free: boolean | null;
}

/**
 * Bekleyen isteği onaylama (süreyi personel belirler) ve reddetme akışı.
 * Sahip ayrıca randevuyu hangi personelin alacağını seçer; müşteri "fark etmez" dediyse seçmek zorunludur.
 * Bugün ve İstekler ekranları aynı akışı paylaşır.
 */
export function useApprovalFlow() {
  const { bump } = useBadge();
  const { isOwner, session } = useSession();
  const { busy, run } = useAction();
  const [approving, setApproving] = useState<Appointment | null>(null);
  const [rejecting, setRejecting] = useState<Appointment | null>(null);
  const [duration, setDuration] = useState(30);
  const [staff, setStaff] = useState<StaffBrief[] | null>(null);
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([]);
  const [staffId, setStaffId] = useState<number | null>(null);

  const startApprove = useCallback(
    (a: Appointment) => {
      setDuration(Math.max(30, a.suggestedDurationMinutes || 30));
      setStaffId(a.staffAssigned === false ? null : a.staffId);
      setApproving(a);
      if (isOwner && staff === null) {
        panel.getStaff().then(setStaff).catch(() => setStaff([]));
      }
    },
    [isOwner, staff],
  );

  // Sahip için: hizmetleri yapabilen personeller ve seçilen süre boyunca o saatte boş olup olmadıkları
  useEffect(() => {
    if (!approving || !isOwner || !staff) {
      setStaffOptions([]);
      return;
    }
    const serviceIds = approving.services.map((s) => s.id);
    const capable = staff.filter((st) => !st.serviceIds || serviceIds.every((id) => st.serviceIds.includes(id)));
    setStaffOptions(capable.map((st) => ({ id: st.id, fullName: st.fullName, free: null })));
    let alive = true;
    const date = approving.startTime.slice(0, 10);
    const time = hm(approving.startTime);
    Promise.all(
      capable.map((st) =>
        panel
          .getFreeSlots(date, duration, st.id)
          .then((slots) => slots.some((t) => hm(t) === time))
          .catch(() => false),
      ),
    ).then((free) => {
      if (alive) setStaffOptions(capable.map((st, i) => ({ id: st.id, fullName: st.fullName, free: free[i] })));
    });
    return () => {
      alive = false;
    };
  }, [approving, isOwner, staff, duration]);

  const confirmApprove = useCallback(async () => {
    if (!approving) return;
    if (approving.staffAssigned === false && staffId == null) {
      notify('Personel seçin', 'Müşteri "fark etmez" dedi. Randevuyu hangi personelin alacağını seçin.');
      return;
    }
    const ok = await run(
      () =>
        panel.approveAppointment(approving.id, {
          durationMinutes: duration,
          staffId: isOwner && staffId != null ? staffId : null,
        }),
      'Onaylanamadı',
    );
    if (ok) {
      const a = approving;
      setApproving(null);
      bump();
      // Onay mesajı: müşteriye WhatsApp'tan tek dokunuşla haber ver (hazır metin, işletme sadece Gönder'e basar).
      const text = approvalMessage(a.customerName, session?.businessName, a.startTime);
      if (whatsappUrl(a.customerPhone, text) && (await confirm('Müşteriye haber ver', 'Onay mesajı WhatsApp’ta hazır; sadece Gönder’e bas.', 'WhatsApp’ı aç'))) {
        if (!(await openWhatsapp(a.customerPhone, text))) notify('WhatsApp açılamadı', 'Telefonda WhatsApp kurulu mu kontrol et.');
      }
    }
  }, [approving, duration, staffId, isOwner, run, bump, session?.businessName]);

  const confirmReject = useCallback(
    async (reason: string) => {
      if (!rejecting) return;
      const ok = await run(() => panel.rejectAppointment(rejecting.id, reason.trim() || null), 'Reddedilemedi');
      if (ok) {
        setRejecting(null);
        bump();
      }
    },
    [rejecting, run, bump],
  );

  return {
    busy,
    isOwner,
    approving,
    rejecting,
    duration,
    setDuration,
    staffOptions,
    staffId,
    setStaffId,
    startApprove,
    startReject: setRejecting,
    cancelApprove: () => setApproving(null),
    cancelReject: () => setRejecting(null),
    confirmApprove,
    confirmReject,
  };
}

export type ApprovalFlow = ReturnType<typeof useApprovalFlow>;
