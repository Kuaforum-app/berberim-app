import assert from 'node:assert/strict';
import test from 'node:test';

import {
  cashCategoryInfo,
  cashPeriodRange,
  categoriesForType,
  expenseSharePercent,
  formatCashDate,
  parseCashAmount,
  paymentMethodLabel,
  signedMoneyText,
} from '../src/core/kasa.ts';

test('cashPeriodRange: bugün, bu hafta (Pazar dahil), bu ay ve son 3 ay', () => {
  // 2027-01-03 Pazar
  const sunday = new Date(2027, 0, 3);
  assert.deepEqual(cashPeriodRange('today', sunday), { from: '2027-01-03', to: '2027-01-03' });
  assert.deepEqual(cashPeriodRange('week', sunday), { from: '2026-12-28', to: '2027-01-03' });
  assert.deepEqual(cashPeriodRange('month', sunday), { from: '2027-01-01', to: '2027-01-03' });
  assert.deepEqual(cashPeriodRange('threeMonths', sunday), { from: '2026-11-01', to: '2027-01-03' });
});

test('parseCashAmount: Türkçe virgül, binlik nokta ve geçersiz girdiler', () => {
  assert.equal(parseCashAmount('450'), 450);
  assert.equal(parseCashAmount('1.250,50'), 1250.5);
  assert.equal(parseCashAmount('85,5'), 85.5);
  assert.equal(parseCashAmount('0'), null);
  assert.equal(parseCashAmount('-100'), null);
  assert.equal(parseCashAmount('abc'), null);
  assert.equal(parseCashAmount(''), null);
});

test('formatCashDate: Bugün, Dün ve kısa tarih', () => {
  const now = new Date(2027, 0, 2);
  assert.equal(formatCashDate('2027-01-02', now), 'Bugün');
  assert.equal(formatCashDate('2027-01-01', now), 'Dün');
  assert.equal(formatCashDate('2026-12-25', now), '25 Ara');
});

test('kategoriler, ödeme yöntemi, yüzde ve işaretli para biçimi', () => {
  assert.equal(categoriesForType('INCOME').length, 3);
  assert.equal(categoriesForType('EXPENSE').length, 6);
  assert.equal(cashCategoryInfo('SUPPLIES').label, 'Malzeme / Boya');
  assert.equal(paymentMethodLabel('TRANSFER'), 'Havale');
  assert.equal(expenseSharePercent(300, 1200), 25);
  assert.equal(expenseSharePercent(100, 0), 0);
  assert.equal(signedMoneyText(500, 'INCOME'), '+500 ₺');
  assert.equal(signedMoneyText(300, 'EXPENSE'), '−300 ₺');
  assert.equal(signedMoneyText(-250, 'NET'), '−250 ₺');
  assert.equal(signedMoneyText(0, 'NET'), '0 ₺');
});
