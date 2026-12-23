import { test } from 'node:test';
import assert from 'node:assert/strict';

import { chooseTime } from '../src/core/slotChoice.ts';

test('istek yok: ilk saat secilir', () => {
  const r = chooseTime(['09:00:00', '10:00:00'], null);
  assert.equal(r.slot, '09:00:00');
  assert.equal(r.customTime, null);
});

test('bos liste: slot null', () => {
  const r = chooseTime([], null);
  assert.equal(r.slot, null);
  assert.equal(r.customTime, null);
});

test('istenen saat listede: o ham deger secilir, ilk saat degil', () => {
  const r = chooseTime(['09:00:00', '15:00:00'], '15:00');
  assert.equal(r.slot, '15:00:00');
  assert.equal(r.customTime, null);
});

test('listede yok: customTime doldurulur', () => {
  const r = chooseTime(['09:00:00'], '15:00');
  assert.equal(r.slot, null);
  assert.equal(r.customTime, '15:00');
});

test('tam tarihli deger eslesir', () => {
  const r = chooseTime(['2026-11-30T15:00:00'], '15:00');
  assert.equal(r.slot, '2026-11-30T15:00:00');
  assert.equal(r.customTime, null);
});
