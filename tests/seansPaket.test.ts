import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  packageStatusMeta,
  paymentSummaryText,
  sessionProgressPercent,
  sessionRatioText,
} from '../src/core/seansPaket.ts';

test('packageStatusMeta durum etiketleri', () => {
  assert.deepEqual(packageStatusMeta('ACTIVE'), { label: 'Aktif', tone: 'accent' });
  assert.deepEqual(packageStatusMeta('COMPLETED'), { label: 'Tamamlandı', tone: 'done' });
  assert.deepEqual(packageStatusMeta('CANCELED'), { label: 'İptal', tone: 'danger' });
});

test('sessionProgressPercent 0-100 arasında hesaplar', () => {
  assert.equal(sessionProgressPercent(0, 8), 0);
  assert.equal(sessionProgressPercent(2, 8), 25);
  assert.equal(sessionProgressPercent(8, 8), 100);
  assert.equal(sessionProgressPercent(10, 8), 100);
  assert.equal(sessionProgressPercent(2, 0), 0);
});

test('sessionRatioText okunaklı oran üretir', () => {
  assert.equal(sessionRatioText(2, 8), '2 / 8 seans');
});

test('paymentSummaryText ödeme durumunu biçimlendirir', () => {
  assert.equal(paymentSummaryText(null, null, null), null);
  assert.equal(paymentSummaryText(4000, 4000, 0), 'Ödendi · 4.000 ₺');
  assert.equal(paymentSummaryText(4000, 2000, 2000), '2.000 ₺ ödendi · 2.000 ₺ kalan');
  assert.equal(paymentSummaryText(4000, 0, 4000), '4.000 ₺ · ödeme bekliyor');
});
