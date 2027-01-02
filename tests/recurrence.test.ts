import { test } from 'node:test';
import assert from 'node:assert/strict';

import { addMonthsSafe, buildRecurrenceDates, recurrenceDatesPreview } from '../src/core/recurrence.ts';

test('buildRecurrenceDates NONE tek gün döner', () => {
  assert.deepEqual(buildRecurrenceDates('2027-01-02', 'NONE', 4), ['2027-01-02']);
});

test('buildRecurrenceDates WEEKLY 7 gün arayla', () => {
  assert.deepEqual(buildRecurrenceDates('2027-01-02', 'WEEKLY', 4), [
    '2027-01-02',
    '2027-01-09',
    '2027-01-16',
    '2027-01-23',
  ]);
});

test('buildRecurrenceDates BIWEEKLY 14 gün arayla', () => {
  assert.deepEqual(buildRecurrenceDates('2027-01-02', 'BIWEEKLY', 3), [
    '2027-01-02',
    '2027-01-16',
    '2027-01-30',
  ]);
});

test('addMonthsSafe ay sonu taşmasını engeller (31 Ocak → 28 Şubat → 31 Mart)', () => {
  assert.equal(addMonthsSafe('2027-01-31', 1), '2027-02-28');
  assert.equal(addMonthsSafe('2027-01-31', 2), '2027-03-31');
  assert.equal(addMonthsSafe('2028-01-31', 1), '2028-02-29'); // artık yıl
});

test('buildRecurrenceDates MONTHLY yıl devrini doğru hesaplar', () => {
  assert.deepEqual(buildRecurrenceDates('2026-11-30', 'MONTHLY', 4), [
    '2026-11-30',
    '2026-12-30',
    '2027-01-30',
    '2027-02-28',
  ]);
});

test('buildRecurrenceDates count alt/üst sınıra sabitlenir', () => {
  assert.equal(buildRecurrenceDates('2027-01-02', 'WEEKLY', 0).length, 1);
  assert.equal(buildRecurrenceDates('2027-01-02', 'WEEKLY', 50).length, 12);
});

test('recurrenceDatesPreview kısa Türkçe tarihler üretir', () => {
  assert.equal(
    recurrenceDatesPreview(['2027-01-02', '2027-01-09', '2027-02-06']),
    '2 Oca, 9 Oca, 6 Şub',
  );
});
