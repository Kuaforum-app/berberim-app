import { useCallback, useEffect, useState } from 'react';

import { useNavigation } from '@react-navigation/native';
import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { confirm, notify } from '../core/dialog';
import { hm } from '../core/format';
import { approvalMessage, openWhatsapp, rebookMessage, rebookUrl, whatsappUrl } from '../core/whatsapp';
import type { Appointment, StaffBrief } from '../models/types';
import * as panel from '../services/panelService';
import { useAction } from './useAction';
import { useBusinessLink } from './useBusinessLink';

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
  const nav = useNavigation<any>();
  const { bump } = useBadge();
  const { isOwner, session } = useSession();
  const { busy, run } = useAction();
  const link = useBusinessLink();
  const [approving, setApproving] = useState<Appointment | null>(null);
  const [rejecting, setRejecting] = useState<Appointment | null>(null);
  const [duration, setDuration] = useState(30);
  const [staff, setStaff] = useState<StaffBrief[] | null>(null);
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([]);
  const [staffId, setStaffId] = useState<number | null>(null);
  const [fillSlot, setFillSlot] = useState(false);

  const startApprove = useCallback(
    (a: Appointment, minutes?: number) => {
      setDuration(minutes ?? Math.max(30, a.suggestedDurationMinutes || 30));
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
      notify('Personel seç', 'Müşteri "fark etmez" dedi. Randevuyu hangi personel alacak, seç.');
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

  const startReject = useCallback((a: Appointment) => {
    setFillSlot(false);
    setRejecting(a);
  }, []);

  const confirmReject = useCallback(
    async (reason: string) => {
      if (!rejecting) return;
      const a = rejecting;
      const ok = await run(() => panel.rejectAppointment(a.id, reason.trim() || null), 'Reddedilemedi');
      if (ok) {
        setRejecting(null);
        bump();
        // a) Müşteriye WhatsApp'tan yeni saat seçme linki gönder
        const url = rebookUrl(link.url, a.services.map((s) => s.id), a.staffAssigned === false ? null : a.staffId);
        if (url && a.customerPhone) {
          const text = rebookMessage(a.customerName, session?.businessName, a.startTime, reason.trim() || null, url);
          if (whatsappUrl(a.customerPhone, text)) {
            const confirmed = await confirm('Müşteriye haber ver', 'Yeni saat seçme linki WhatsApp’ta hazır; sadece Gönder’e bas.', 'WhatsApp’ı aç');
            if (confirmed) {
              const opened = await openWhatsapp(a.customerPhone, text);
              if (!opened) notify('WhatsApp açılamadı', 'Telefonda WhatsApp kurulu mu kontrol et.');
            }
          }
        }
        // b) Eğer "Bu saate kendi müşterimi yazacağım" seçiliyse elle randevu ekleme sayfasını aç
        if (fillSlot) {
          nav.navigate('ManualAppointment', {
            date: a.startTime.slice(0, 10),
            time: hm(a.startTime),
            staffId: a.staffAssigned === false ? null : a.staffId,
          });
        }
      }
    },
    [rejecting, run, bump, link.url, session?.businessName, fillSlot, nav],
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
    fillSlot,
    setFillSlot,
    startApprove,
    startReject,
    cancelApprove: () => setApproving(null),
    cancelReject: () => setRejecting(null),
    confirmApprove,
    confirmReject,
  };
}

export type ApprovalFlow = ReturnType<typeof useApprovalFlow>;
