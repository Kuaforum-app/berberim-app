import type { Appointment, PanelNotification } from '../models/types';

export const hatirlatmaAnahtari = (a: { id: number; startTime: string }) => `${a.id}@${a.startTime}`;

export function hatirlatilacaklar(p: {
  bildirimler: PanelNotification[];
  randevular: Appointment[];
  kapatilan: ReadonlySet<string>;
  staffId: number | null;
  now: number;
}): Appointment[] {
  const staffId = p.staffId;
  if (staffId === null) return [];
  const reminderIds = new Set<number>();
  for (const n of p.bildirimler) {
    if (n.type === 'REMINDER' && n.state === 'ACTION' && n.appointmentId != null) {
      reminderIds.add(n.appointmentId);
    }
  }
  return p.randevular
    .filter((a) => {
      if (!reminderIds.has(a.id)) return false;
      if (a.status !== 'CONFIRMED') return false;
      if (a.staffId !== staffId) return false;
      if (!a.customerPhone || !a.customerPhone.trim()) return false;
      if (a.customerRemindedAt) return false;
      if (new Date(a.startTime).getTime() <= p.now) return false;
      if (p.kapatilan.has(hatirlatmaAnahtari(a))) return false;
      return true;
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}
