import { useSession } from '../context/SessionContext';
import { notify } from '../core/dialog';
import { openWhatsapp, reminderMessage } from '../core/whatsapp';
import type { Appointment } from '../models/types';
import * as panel from '../services/panelService';

export function useSendReminder() {
  const { session } = useSession();
  return async (a: Appointment): Promise<Appointment | null> => {
    const ok = await openWhatsapp(a.customerPhone, reminderMessage(a.customerName, session?.businessName, a.startTime, a.manageUrl));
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
