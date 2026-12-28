import { test } from 'node:test';
import assert from 'node:assert/strict';

import { sayiMetni } from '../src/core/bildirimSayisi.ts';

test('-1 → null', () => {
  assert.equal(sayiMetni(-1), null);
});

test('0 → null', () => {
  assert.equal(sayiMetni(0), null);
});

test('1 → "1"', () => {
  assert.equal(sayiMetni(1), '1');
});

test('9 → "9"', () => {
  assert.equal(sayiMetni(9), '9');
});

test('10 → "9+"', () => {
  assert.equal(sayiMetni(10), '9+');
});

test('250 → "9+"', () => {
  assert.equal(sayiMetni(250), '9+');
});
