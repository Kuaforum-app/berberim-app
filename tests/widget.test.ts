import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Appointment } from '../src/models/types.ts';
import { buildWidgetSnapshot } from '../src/core/widget.ts';

const D = '2027-01-02';
const at = (h: string) => new Date(`${D}T${h}:00`).getTime();

const mk = (
  id: number,
  start: string,
  end: string,
  status: Appointment['status'],
  customerName: string,
  services: string[],
  durationMinutes = 30,
  staffId = 1,
) =>
  ({
    id,
    staffId,
    staffName: 'Usta',
    customerName,
    customerPhone: '5321112233',
    services: services.map((name, i) => ({ id: i + 1, name, price: 300, durationMinutes: 30 })),
    startTime: `${D}T${start}:00`,
    endTime: `${D}T${end}:00`,
    durationMinutes,
    suggestedDurationMinutes: durationMinutes,
    totalPrice: 300,
    status,
    source: 'ONLINE',
    note: null,
    rejectReason: null,
    createdAt: `${D}T08:00:00`,
    staffAssigned: true,
  }) as Appointment;

test('buildWidgetSnapshot sıradaki randevu, kalan ve bekleyen istek sayısını hesaplar', () => {
  const list = [
    mk(1, '09:00', '09:30', 'COMPLETED', 'Ali', ['Saç Kesimi'], 30),
    mk(2, '10:30', '11:15', 'CONFIRMED', 'Ayşe Yılmaz', ['Saç Kesimi', 'Fön'], 45),
    mk(3, '12:00', '12:30', 'PENDING', 'Mehmet', ['Sakal'], 30),
    mk(4, '13:00', '13:30', 'CANCELED', 'Can', ['Saç'], 30),
  ];

  const snap = buildWidgetSnapshot({
    businessName: 'Lale Kuaför',
    date: D,
    appointments: list,
    pendingCount: 2,
    closedToday: false,
    staffId: null,
    nowMs: at('10:05'),
  });

  assert.equal(snap.signedIn, true);
  assert.equal(snap.businessName, 'Lale Kuaför');
  assert.equal(snap.remainingCount, 2); // 1 CONFIRMED + 1 PENDING (COMPLETED ve CANCELED hariç)
  assert.equal(snap.totalCount, 3);
  assert.equal(snap.pendingCount, 2);
  assert.equal(snap.updatedAt, '10:05');
  assert.deepEqual(snap.next, {
    time: '10:30',
    customerName: 'Ayşe Yılmaz',
    serviceSummary: 'Saç Kesimi + Fön · 45 dk',
    inProgress: false,
    minutes: 25,
  });
});

test('buildWidgetSnapshot devam eden randevuyu inProgress=true olarak işaretler', () => {
  const list = [mk(1, '10:00', '10:45', 'CONFIRMED', 'Zeynep', ['Manikür'], 45)];
  const snap = buildWidgetSnapshot({
    businessName: '',
    date: D,
    appointments: list,
    pendingCount: 0,
    closedToday: false,
    staffId: null,
    nowMs: at('10:15'),
  });
  assert.equal(snap.businessName, 'HadiBakıma');
  assert.equal(snap.next?.inProgress, true);
  assert.equal(snap.next?.minutes, 30);
});

test('buildWidgetSnapshot randevu kalmayınca next=null döner', () => {
  const list = [mk(1, '09:00', '09:30', 'COMPLETED', 'Ali', ['Saç'], 30)];
  const snap = buildWidgetSnapshot({
    businessName: 'Stüdyo',
    date: D,
    appointments: list,
    pendingCount: 0,
    closedToday: false,
    staffId: null,
    nowMs: at('15:00'),
  });
  assert.equal(snap.next, null);
  assert.equal(snap.remainingCount, 0);
  assert.equal(snap.totalCount, 1);
});
