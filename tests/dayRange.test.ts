import { test } from 'node:test';
import assert from 'node:assert/strict';

import { nextDay, collectDays } from '../src/core/dayRange.ts';

test('nextDay: ay sonu 31 Ocak → 1 Şubat', () => {
  assert.equal(nextDay('2024-01-31'), '2024-02-01');
});

test('nextDay: yıl sonu 31 Aralık → 1 Ocak', () => {
  assert.equal(nextDay('2024-12-31'), '2025-01-01');
});

test('nextDay: 29 Şubat 2028 (artık yıl) → 1 Mart', () => {
  assert.equal(nextDay('2028-02-29'), '2028-03-01');
});

test('nextDay: 2027-03-28 → 2027-03-29', () => {
  assert.equal(nextDay('2027-03-28'), '2027-03-29');
});

test('collectDays: 14 → tek istek, from yok', async () => {
  const calls: { count: number; from?: string }[] = [];
  const result = await collectDays((count, from) => {
    calls.push({ count, from });
    const items = Array.from({ length: count }, (_, i) => ({
      date: `2025-01-${String(i + 1).padStart(2, '0')}`,
    }));
    return Promise.resolve(items);
  }, 14);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].count, 14);
  assert.equal(calls[0].from, undefined);
  assert.equal(result.length, 14);
});

test('collectDays: 61 → istekler 31 ve 30, ikinci from doğru, tarihler kesintisiz ve tekrarsız', async () => {
  const calls: { count: number; from?: string }[] = [];
  let cursor = new Date(Date.UTC(2025, 0, 1));
  const result = await collectDays((count, from) => {
    calls.push({ count, from });
    const items: { date: string }[] = [];
    for (let i = 0; i < count; i++) {
      const y = cursor.getUTCFullYear();
      const m = String(cursor.getUTCMonth() + 1).padStart(2, '0');
      const d = String(cursor.getUTCDate()).padStart(2, '0');
      items.push({ date: `${y}-${m}-${d}` });
      cursor = new Date(Date.UTC(y, cursor.getUTCMonth(), cursor.getUTCDate() + 1));
    }
    return Promise.resolve(items);
  }, 61);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].count, 31);
  assert.equal(calls[0].from, undefined);
  assert.equal(calls[1].count, 30);
  const lastFirst = result[30].date;
  assert.equal(calls[1].from, nextDay(lastFirst));
  assert.equal(result.length, 61);
  for (let i = 1; i < result.length; i++) {
    assert.equal(result[i].date, nextDay(result[i - 1].date));
  }
});

test('collectDays: boş yanıtta sonsuz döngü yok', async () => {
  const result = await collectDays(() => Promise.resolve([]), 61);
  assert.equal(result.length, 0);
});
