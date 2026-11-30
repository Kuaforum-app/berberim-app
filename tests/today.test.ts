/** Bugün ekranının saf hesapları: sıradaki randevu ve boş aralıklar (src/core/today.ts). */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Appointment } from '../src/models/types.ts';
import { mergeSlots, pickNext } from '../src/core/today.ts';

const D = '2026-11-30';
const mk = (id: number, start: string, end: string, status: Appointment['status'] = 'CONFIRMED', staffId = 1) =>
  ({ id, startTime: `${D}T${start}:00`, endTime: `${D}T${end}:00`, status, staffId }) as Appointment;
const at = (h: string) => new Date(`${D}T${h}:00`).getTime();

test('boş saatler: ardışık 15 dk başlangıçlar aralığa birleşir', () => {
  const slots = ['09:00:00', '09:15:00', '09:30:00', '11:00:00', '11:15:00'];
  const want = [
    { start: '09:00', end: '09:45' },
    { start: '11:00', end: '11:30' },
  ];
  assert.deepEqual(mergeSlots(slots, 15, 0), want);
  assert.deepEqual(mergeSlots([...slots].reverse(), 15, 0), want);
});

test('boş saatler: geçmiş başlangıçlar atılır, boş liste boş döner', () => {
  assert.deepEqual(mergeSlots(['09:00:00', '09:15:00', '09:30:00'], 15, 9 * 60 + 20), [{ start: '09:30', end: '09:45' }]);
  assert.deepEqual(mergeSlots([], 15, 0), []);
});

test('sıradaki: bekleyen istek sayılmaz, kalan dakika', () => {
  const n = pickNext([mk(1, '10:00', '10:30', 'PENDING'), mk(2, '11:00', '11:30')], at('10:50'), null);
  assert.equal(n?.appt.id, 2);
  assert.equal(n?.inProgress, false);
  assert.equal(n?.minutes, 10);
});

test('sıradaki: başlamış randevuda bitişe kalan', () => {
  const n = pickNext([mk(1, '11:00', '11:30')], at('11:10'), null);
  assert.equal(n?.inProgress, true);
  assert.equal(n?.minutes, 20);
});

test('sıradaki: personel süzgeci, bitmiş ve tamamlananlar atlanır', () => {
  const list = [mk(1, '10:00', '10:30', 'CONFIRMED', 2), mk(2, '12:00', '12:30')];
  assert.equal(pickNext(list, at('09:00'), 1)?.appt.id, 2);
  assert.equal(pickNext(list, at('09:00'), null)?.appt.id, 1);
  assert.equal(pickNext([mk(3, '08:00', '08:30'), mk(4, '09:00', '09:30', 'COMPLETED')], at('08:45'), null), null);
});
