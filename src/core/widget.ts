import type { Appointment } from '../models/types';
import { hm, minutesText } from './format.ts';
import { pickNext, todayTotals } from './today.ts';

export interface WidgetNextInfo {
  time: string;
  customerName: string;
  serviceSummary: string;
  inProgress: boolean;
  minutes: number;
}

export interface WidgetSnapshot {
  signedIn: boolean;
  businessName: string;
  date: string;
  remainingCount: number;
  totalCount: number;
  pendingCount: number;
  closedToday: boolean;
  next: WidgetNextInfo | null;
  updatedAt: string;
}

export interface WidgetSnapshotInput {
  businessName: string | null | undefined;
  date: string;
  appointments: Appointment[];
  pendingCount: number;
  closedToday: boolean;
  staffId: number | null;
  nowMs: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Android ana ekran widget'ı için bugünün özetini (sıradaki randevu, bugün kalan, bekleyen istek) üretir.
 */
export function buildWidgetSnapshot(input: WidgetSnapshotInput): WidgetSnapshot {
  const totals = todayTotals(input.appointments);
  const nextInfo = pickNext(input.appointments, input.nowMs, input.staffId);
  const nowDate = new Date(input.nowMs);
  const updatedAt = `${pad(nowDate.getHours())}:${pad(nowDate.getMinutes())}`;

  let next: WidgetNextInfo | null = null;
  if (nextInfo) {
    const svc = nextInfo.appt.services.map((s) => s.name).join(' + ') || 'Randevu';
    const dur = minutesText(nextInfo.appt.durationMinutes);
    next = {
      time: hm(nextInfo.appt.startTime),
      customerName: nextInfo.appt.customerName || 'Müşteri',
      serviceSummary: dur ? `${svc} · ${dur}` : svc,
      inProgress: nextInfo.inProgress,
      minutes: Math.max(0, nextInfo.minutes),
    };
  }

  return {
    signedIn: true,
    businessName: input.businessName?.trim() || 'HadiBakıma',
    date: input.date,
    remainingCount: totals.remaining,
    totalCount: totals.count,
    pendingCount: Math.max(0, input.pendingCount),
    closedToday: input.closedToday,
    next,
    updatedAt,
  };
}
