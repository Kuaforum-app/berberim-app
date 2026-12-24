import { test } from 'node:test';
import assert from 'node:assert/strict';

import { stripCount } from '../src/core/dayStrip.ts';

test('14 içinde: değişmez', () => {
  assert.equal(stripCount(14, '2025-01-15', '2025-01-20'), 14);
});

test('20. gün → 28', () => {
  assert.equal(stripCount(14, '2025-01-15', '2025-02-04'), 28);
});

test('60. gün → 61', () => {
  assert.equal(stripCount(14, '2025-01-15', '2025-03-16'), 61);
});

test('61. gün: değişmez (MAX_DAYS dışı)', () => {
  assert.equal(stripCount(14, '2025-01-15', '2025-03-17'), 14);
});

test('geçmiş: değişmez', () => {
  assert.equal(stripCount(14, '2025-01-15', '2025-01-10'), 14);
});

test('42 iken yakın gün seçilince küçülmez', () => {
  assert.equal(stripCount(42, '2025-01-15', '2025-01-20'), 42);
});

test('yıl sonu geçişi', () => {
  assert.equal(stripCount(14, '2025-12-25', '2026-01-15'), 28);
});

test('ay sonu geçişi', () => {
  assert.equal(stripCount(14, '2025-01-31', '2025-02-15'), 28);
});
