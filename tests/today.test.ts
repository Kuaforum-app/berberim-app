/** Bugün ekranının saf hesapları: sıradaki randevu ve boş aralıklar (src/core/today.ts). */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Appointment } from '../src/models/types.ts';
import { mergeSlots, pickNext, todayTotals } from '../src/core/today.ts';

const D = '2026-11-30';
const mk = (id: number, start: string, end: string, status: Appointment['status'] = 'CONFIRMED', staffId = 1, totalPrice = 0) =>
  ({ id, startTime: `${D}T${start}:00`, endTime: `${D}T${end}:00`, status, staffId, totalPrice }) as Appointment;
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

test('özet: tamamlanan ve günün toplamı ayrı; iptal/gelmedi sayılmaz', () => {
  const list = [
    mk(1, '09:00', '09:30', 'COMPLETED', 1, 300),
    mk(2, '10:00', '10:30', 'CONFIRMED', 1, 400),
    mk(3, '11:00', '11:30', 'PENDING', 1, 250),
    mk(4, '12:00', '12:30', 'CANCELED', 1, 999),
    mk(5, '13:00', '13:30', 'NO_SHOW', 1, 999),
  ];
  // "2 randevu · 0 ₺" değil: 300 tamamlandı, günün toplamı 950 (iptal 999 ve gelmedi 999 girmez)
  assert.deepEqual(todayTotals(list), { count: 3, completed: 300, completedCount: 1, total: 950, noShowCount: 1, remaining: 2 });
});

test('özet: tamamlanan randevu sayısı ayrı sayılır', () => {
  const list = [
    mk(1, '09:00', '09:30', 'COMPLETED', 1, 300),
    mk(2, '10:00', '10:30', 'COMPLETED', 1, 450),
    mk(3, '11:00', '11:30', 'CONFIRMED', 1, 400),
    mk(4, '12:00', '12:30', 'NO_SHOW', 1, 999),
  ];
  const t = todayTotals(list);
  assert.equal(t.completedCount, 2);
  assert.equal(t.count, 3);
  assert.equal(t.completed, 750);
  assert.equal(t.remaining, 1);
});

test('özet: gelmedi ayrı sayılır, kalan eksiye düşmez', () => {
  const list = [
    mk(1, '09:00', '09:30', 'COMPLETED', 1, 300),
    mk(2, '10:00', '10:30', 'NO_SHOW', 1, 400),
    mk(3, '11:00', '11:30', 'NO_SHOW', 1, 400),
  ];
  const t = todayTotals(list);
  // gelmedi randevu toplam sayıya girmez: 1 randevu, hepsi bitti → kalan 0 (eksi değil)
  assert.equal(t.count, 1);
  assert.equal(t.noShowCount, 2);
  assert.equal(t.remaining, 0);
  // hiç randevu yokken de eksi yok
  assert.equal(todayTotals([mk(1, '09:00', '09:30', 'NO_SHOW', 1, 0)]).remaining, 0);
});

test('özet: boş gün sıfır döner, fiyatı olmayan randevu 0 sayılır', () => {
  assert.deepEqual(todayTotals([]), { count: 0, completed: 0, completedCount: 0, total: 0, noShowCount: 0, remaining: 0 });
  assert.deepEqual(todayTotals([mk(1, '09:00', '09:30', 'COMPLETED', 1, 0)]), {
    count: 1,
    completed: 0,
    completedCount: 1,
    total: 0,
    noShowCount: 0,
    remaining: 0,
  });
});
