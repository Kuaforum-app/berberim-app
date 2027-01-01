import type { Appointment, PanelNotification } from '../models/types';
import { hm, relativeDay } from './format.ts';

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

export interface ReminderExtras {
  locationUrl?: string | null;
  reminderNote?: string | null;
}

export function reminderMessage(
  customerName: string,
  businessName: string | null | undefined,
  startTime: string,
  manageUrl?: string | null,
  extras?: ReminderExtras,
): string {
  const ad = customerName.trim().split(/\s+/)[0] || '';
  const yer = businessName?.trim() ? ' ' + businessName.trim() : '';
  const gun = relativeDay(startTime.slice(0, 10));
  const ne = gun === 'Bugün' ? 'bugün' : gun === 'Yarın' ? 'yarın' : gun;
  const base =
    'Merhaba ' + ad + ', ' + ne + ' saat ' + hm(startTime) + yer + ' randevunu hatırlatırız. Gelemeyeceksen lütfen haber ver.';
  const lines: string[] = [base];
  const not = extras?.reminderNote?.trim();
  if (not) lines.push('Not: ' + not);
  const konum = extras?.locationUrl?.trim();
  if (konum) lines.push('Konum: ' + konum);
  const link = manageUrl?.trim();
  if (link) lines.push('Randevun: ' + link);
  return lines.join('\n');
}
