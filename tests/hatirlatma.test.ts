/** hatirlatilacaklar ve hatirlatmaAnahtari saf işlevlerinin birim testleri (src/core/hatirlatma.ts). */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { hatirlatilacaklar, hatirlatmaAnahtari } from '../src/core/hatirlatma.ts';
import type { Appointment, PanelNotification } from '../src/models/types.ts';

const now = new Date('2025-01-15T10:00:00').getTime();

function appt(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: 1,
    staffId: 10,
    staffName: 'Ali',
    customerName: 'Ayşe',
    customerPhone: '905551112233',
    services: [{ id: 1, name: 'Saç', price: 100, durationMinutes: 30 }],
    startTime: '2025-01-15T12:00:00',
    endTime: '2025-01-15T12:30:00',
    durationMinutes: 30,
    suggestedDurationMinutes: 30,
    totalPrice: 100,
    status: 'CONFIRMED',
    source: 'ONLINE',
    note: null,
    rejectReason: null,
    createdAt: '2025-01-14T10:00:00',
    staffAssigned: true,
    customerRemindedAt: null,
    ...overrides,
  };
}

function notif(overrides: Partial<PanelNotification> = {}): PanelNotification {
  return {
    id: 1,
    type: 'REMINDER',
    title: 'Hatırlat',
    body: null,
    appointmentId: 1,
    staffId: 10,
    createdAt: '2025-01-15T09:00:00',
    state: 'ACTION',
    stateLabel: 'Müşteriye hatırlat',
    ...overrides,
  };
}

test('uygun randevu döner', () => {
  const result = hatirlatilacaklar({
    bildirimler: [notif()],
    randevular: [appt()],
    kapatilan: new Set(),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 1);
});

test('hatırlatılmış randevu dönmez', () => {
  const result = hatirlatilacaklar({
    bildirimler: [notif()],
    randevular: [appt({ customerRemindedAt: '2025-01-15T09:30:00' })],
    kapatilan: new Set(),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 0);
});

test('telefonsuz randevu dönmez', () => {
  const result = hatirlatilacaklar({
    bildirimler: [notif()],
    randevular: [appt({ customerPhone: null })],
    kapatilan: new Set(),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 0);
});

test('boşluk telefonsuz randevu dönmez', () => {
  const result = hatirlatilacaklar({
    bildirimler: [notif()],
    randevular: [appt({ customerPhone: '   ' })],
    kapatilan: new Set(),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 0);
});

test('saati geçmiş randevu dönmez', () => {
  const result = hatirlatilacaklar({
    bildirimler: [notif()],
    randevular: [appt({ startTime: '2025-01-15T09:00:00' })],
    kapatilan: new Set(),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 0);
});

test('başka personelin randevusu dönmez', () => {
  const result = hatirlatilacaklar({
    bildirimler: [notif()],
    randevular: [appt({ staffId: 20 })],
    kapatilan: new Set(),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 0);
});

test('onaysız randevu dönmez', () => {
  const result = hatirlatilacaklar({
    bildirimler: [notif()],
    randevular: [appt({ status: 'PENDING' })],
    kapatilan: new Set(),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 0);
});

test('bildirimi olmayan randevu dönmez', () => {
  const result = hatirlatilacaklar({
    bildirimler: [],
    randevular: [appt()],
    kapatilan: new Set(),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 0);
});

test('bildirimi DONE olan randevu dönmez', () => {
  const result = hatirlatilacaklar({
    bildirimler: [notif({ state: 'DONE' })],
    randevular: [appt()],
    kapatilan: new Set(),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 0);
});

test('kapatılmış randevu dönmez', () => {
  const a = appt();
  const result = hatirlatilacaklar({
    bildirimler: [notif()],
    randevular: [a],
    kapatilan: new Set([hatirlatmaAnahtari(a)]),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 0);
});

test('saati değişince kapatılan yeniden döner', () => {
  const a = appt();
  const key = hatirlatmaAnahtari(a);
  const moved = appt({ startTime: '2025-01-15T14:00:00' });
  const result = hatirlatilacaklar({
    bildirimler: [notif()],
    randevular: [moved],
    kapatilan: new Set([key]),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].startTime, '2025-01-15T14:00:00');
});

test('iki randevu saat sırasıyla gelir', () => {
  const a1 = appt({ id: 1, startTime: '2025-01-15T14:00:00' });
  const a2 = appt({ id: 2, startTime: '2025-01-15T12:00:00' });
  const result = hatirlatilacaklar({
    bildirimler: [notif({ id: 1, appointmentId: 1 }), notif({ id: 2, appointmentId: 2 })],
    randevular: [a1, a2],
    kapatilan: new Set(),
    staffId: 10,
    now,
  });
  assert.equal(result.length, 2);
  assert.equal(result[0].id, 2);
  assert.equal(result[1].id, 1);
});

test('staffId null -> boş', () => {
  const result = hatirlatilacaklar({
    bildirimler: [notif()],
    randevular: [appt()],
    kapatilan: new Set(),
    staffId: null,
    now,
  });
  assert.equal(result.length, 0);
});
