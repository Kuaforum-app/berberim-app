import { useSession } from '../context/SessionContext';
import { notify } from '../core/dialog';
import { mapsLink } from '../core/location';
import { openWhatsapp, reminderMessage } from '../core/whatsapp';
import type { Appointment } from '../models/types';
import * as panel from '../services/panelService';
import { loadBusinessSummary } from './usePlan';

export function useSendReminder() {
  const { session } = useSession();
  return async (a: Appointment): Promise<Appointment | null> => {
    const biz = await loadBusinessSummary().catch(() => null);
    const locationUrl =
      biz?.latitude != null && biz?.longitude != null ? mapsLink(biz.latitude, biz.longitude) : null;
    const text = reminderMessage(
      a.customerName,
      session?.businessName ?? biz?.name,
      a.startTime,
      a.manageUrl,
      { locationUrl, reminderNote: biz?.reminderNote },
    );
    const ok = await openWhatsapp(a.customerPhone, text);
    if (!ok) {
      notify('WhatsApp açılamadı', 'Müşterinin telefon numarası yok ya da geçersiz.');
      return null;
    }
    if (a.status === 'CONFIRMED') {
      try {
        return await panel.markReminded(a.id);
      } catch {
        return a;
      }
    }
    return a;
  };
}
