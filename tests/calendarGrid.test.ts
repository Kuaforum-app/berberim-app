/** Takvim ızgarası saf hesap testleri (src/core/calendarGrid.ts). */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Appointment, TimeBlock } from '../src/models/types.ts';
import { buildGrid, minutesOf, HOUR_PX, MIN_GAP_MINUTES } from '../src/core/calendarGrid.ts';

const D = '2026-11-30';
const mkAppt = (
  id: number,
  start: string,
  end: string,
  status: Appointment['status'] = 'CONFIRMED'
): Appointment => ({
  id,
  staffId: 1,
  staffName: 'Staff',
  customerName: 'Customer',
  customerPhone: null,
  services: [],
  startTime: `${D}T${start}:00`,
  endTime: `${D}T${end}:00`,
  durationMinutes: 30,
  suggestedDurationMinutes: 30,
  totalPrice: 100,
  status,
  source: 'ONLINE',
  note: null,
  rejectReason: null,
  createdAt: `${D}T00:00:00`,
  staffAssigned: true,
  customerRemindedAt: null,
});

const mkBlock = (id: number, start: string, end: string): TimeBlock => ({
  id,
  staffId: 1,
  staffName: 'Staff',
  startTime: `${D}T${start}:00`,
  endTime: `${D}T${end}:00`,
  reason: 'Break',
});

test('minutesOf: ISO stringi dakikaya çevirir', () => {
  assert.equal(minutesOf('2026-11-30T09:15:00'), 9 * 60 + 15);
  assert.equal(minutesOf('2026-11-30T00:00:00'), 0);
  assert.equal(minutesOf('2026-11-30T23:59:00'), 23 * 60 + 59);
});

test('olay ve slot yoksa null döner', () => {
  const res = buildGrid([], [], [], 15, 0);
  assert.equal(res, null);
});

test('aralık yuvarlama: 09:15-10:00 randevu + slotlar 13:00,13:15 step 15 -> startMin 540, endMin 840', () => {
  const appts = [mkAppt(1, '09:15', '10:00')];
  const slots = ['13:00:00', '13:15:00'];
  const res = buildGrid(appts, [], slots, 15, 0);
  assert.ok(res !== null);
  assert.equal(res!.startMin, 540); // 09:00
  assert.equal(res!.endMin, 840); // 14:00 (son slot 13:15 + 15 = 13:30, saat başına yukarı yuvarlama -> 14:00)
});

test('CANCELED ve REJECTED atılır, PENDING kalır', () => {
  const appts = [
    mkAppt(1, '10:00', '10:30', 'CANCELED'),
    mkAppt(2, '10:00', '10:30', 'REJECTED'),
    mkAppt(3, '10:00', '10:30', 'PENDING'),
  ];
  const res = buildGrid(appts, [], [], 15, 0);
  assert.ok(res !== null);
  assert.equal(res!.events.length, 1);
  assert.equal(res!.events[0].key, 'a3');
});

test('çakışma: 10:00-11:00 CONFIRMED ve 10:30-11:00 PENDING -> ikisi lanes 2, serit 0 ve 1; ayrica 12:00-12:30 tek olay lanes 1 lane 0', () => {
  const appts = [
    mkAppt(1, '10:00', '11:00', 'CONFIRMED'),
    mkAppt(2, '10:30', '11:00', 'PENDING'),
    mkAppt(3, '12:00', '12:30', 'CONFIRMED'),
  ];
  const res = buildGrid(appts, [], [], 15, 0);
  assert.ok(res !== null);
  const ev1 = res!.events.find((e) => e.key === 'a1')!;
  const ev2 = res!.events.find((e) => e.key === 'a2')!;
  const ev3 = res!.events.find((e) => e.key === 'a3')!;
  assert.equal(ev1.lanes, 2);
  assert.equal(ev2.lanes, 2);
  assert.equal(ev1.lane, 0);
  assert.equal(ev2.lane, 1);
  assert.equal(ev3.lanes, 1);
  assert.equal(ev3.lane, 0);
});

test('şerit tekrar kullanımı: 10:00-12:00, 10:00-10:30, 10:30-11:00 -> üçüncüsü serit 1, hepsi lanes 2', () => {
  const appts = [
    mkAppt(1, '10:00', '12:00'),
    mkAppt(2, '10:00', '10:30'),
    mkAppt(3, '10:30', '11:00'),
  ];
  const res = buildGrid(appts, [], [], 15, 0);
  assert.ok(res !== null);
  const ev1 = res!.events.find((e) => e.key === 'a1')!;
  const ev2 = res!.events.find((e) => e.key === 'a2')!;
  const ev3 = res!.events.find((e) => e.key === 'a3')!;
  assert.equal(ev1.lanes, 2);
  assert.equal(ev2.lanes, 2);
  assert.equal(ev3.lanes, 2);
  // İlk iki olay çakışır: ev1 lane 0, ev2 lane 1
  // Üçüncü olay ev2 bitişi (10:30) ile başladığı için lane 1'i tekrar kullanabilir
  assert.equal(ev1.lane, 0);
  assert.equal(ev2.lane, 1);
  assert.equal(ev3.lane, 1);
});

test('blok olay olur: kind block, key b+id', () => {
  const blocks = [mkBlock(5, '14:00', '15:00')];
  const res = buildGrid([], blocks, [], 15, 0);
  assert.ok(res !== null);
  assert.equal(res!.events.length, 1);
  const ev = res!.events[0];
  assert.equal(ev.kind, 'block');
  assert.equal(ev.key, 'b5');
  assert.ok(ev.block !== undefined);
});

test('boşluk: slotlar 14:00,14:15,14:30,14:45 ve 16:00 (step 15) -> nowMinutes 0 ile tek boşluk 14:00-15:00 (16:00-16:15 kisa); nowMinutes 14*60+30 ile 14:30-15:00', () => {
  const slots = ['14:00:00', '14:15:00', '14:30:00', '14:45:00', '16:00:00'];
  // nowMinutes = 0 (gece yarısı)
  let res = buildGrid([], [], slots, 15, 0);
  assert.ok(res !== null);
  assert.equal(res!.gaps.length, 1);
  assert.equal(res!.gaps[0].start, '14:00');
  assert.equal(res!.gaps[0].end, '15:00');

  // nowMinutes = 14:30 (870 dakika)
  res = buildGrid([], [], slots, 15, 14 * 60 + 30);
  assert.ok(res !== null);
  assert.equal(res!.gaps.length, 1);
  assert.equal(res!.gaps[0].start, '14:30');
  assert.equal(res!.gaps[0].end, '15:00');
});
