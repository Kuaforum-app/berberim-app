/**
 * Telefon ve şifre kurallarının testleri. Bu dosya web (hadibakima-web) ve mobil (hadibakima-app)
 * depolarında BİREBİR AYNIDIR; test ettiği src/core/phone.ts ve password.ts de öyle.
 * Kurallar sunucudaki PhoneUtil / PasswordPolicy ile uyumlu olmalı: biri değişirse üçü birlikte değişir.
 *
 * Çalıştırma: npm test  (Node'un kendi test aracı; ek paket gerekmez)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { COUNTRIES, cleanPhoneInput, composePhone, displayPhone, formatNational, isValidPhoneValue, parsePhone, TURKEY } from '../src/core/phone.ts';
import { checkPassword } from '../src/core/password.ts';

const DE = COUNTRIES.find((c) => c.iso === 'DE')!;

test('telefon: TR numarası her yazılış biçiminden aynı haneye çözülür', () => {
  for (const v of ['5321234567', '05321234567', '0532 123 45 67', '+90 532 123 45 67', '0090 532 123 45 67']) {
    const p = parsePhone(v);
    assert.equal(p.country.iso, 'TR', v);
    assert.equal(p.digits, '5321234567', v);
  }
});

test('telefon: yabancı numara ülke koduna göre ayrılır', () => {
  const p = parsePhone('+49 151 23456789');
  assert.equal(p.country.iso, 'DE');
  assert.equal(p.digits, '15123456789');
});

test('telefon: sunucuya giden ve ekranda görünen biçim', () => {
  assert.equal(formatNational(TURKEY, '5321234567'), '532 123 45 67');
  assert.equal(composePhone(TURKEY, '532 123 45 67'), '+90 532 123 45 67');
  assert.equal(composePhone(TURKEY, ''), '');
  assert.equal(displayPhone('+90 532 123 45 67'), '0532 123 45 67');
  assert.equal(displayPhone('+49 15123456789'), '+49 151 234 567 89');
  assert.equal(displayPhone(null), '');
  assert.equal(composePhone(DE, '15123456789'), '+49 151 234 567 89');
});

test('telefon: geçerlilik — TR cep zorunlu, sabit hat yalnız izin verilince', () => {
  assert.equal(isValidPhoneValue('0532 123 45 67'), true);
  assert.equal(isValidPhoneValue('0212 555 12 34'), false);
  assert.equal(isValidPhoneValue('0212 555 12 34', { landline: true }), true);
  assert.equal(isValidPhoneValue('532 180 41'), false, 'eksik hane');
  assert.equal(isValidPhoneValue('+49 151 2345'), true, 'yabancı 6+ hane');
  assert.equal(isValidPhoneValue('+49 12345'), false, 'yabancı 6 haneden kısa');
});

test('şifre: güvenli şifre kabul edilir', () => {
  const r = checkPassword('Makas2026!');
  assert.equal(r.ok, true);
  assert.equal(r.problem, null);
  assert.ok(r.score >= 3);
});

test('şifre: her kural kendi mesajıyla reddeder', () => {
  const cases: [string, RegExp][] = [
    ['abc12', /en az 8/],
    ['sadeceharf', /harf ve bir rakam/],
    ['12345678', /harf ve bir rakam/],
    ['sifre123', /yaygın/],
    ['Şifre123', /yaygın/],
    ['aaaa1bcz9', /art arda 4/],
    ['xy12345q', /sıralı/],
    ['qabcdeq7', /sıralı/],
  ];
  for (const [pw, msg] of cases) {
    const r = checkPassword(pw);
    assert.equal(r.ok, false, pw);
    assert.match(r.problem ?? '', msg, pw);
  }
});

test('şifre: 100 karakterden uzun kabul edilmez, boş şifre puan almaz', () => {
  assert.equal(checkPassword('a1' + 'x9'.repeat(50)).ok, false);
  assert.equal(checkPassword('').score, 0);
});

// ---- Paket (kombo): parçalar tek tek seçilince pakete çevrilir ----
import { mergeIntoPackages } from '../src/core/combo.ts';

const SVC = [
  { id: 1, name: 'Saç kesimi', price: 300, durationMinutes: 30 },
  { id: 2, name: 'Sakal', price: 150, durationMinutes: 15 },
  { id: 3, name: 'Yıkama', price: 100, durationMinutes: 10 },
  { id: 10, name: 'Saç + sakal', price: 400, durationMinutes: 45, includesServiceIds: [1, 2] },
  { id: 11, name: 'Saç + sakal + yıkama', price: 500, durationMinutes: 55, includesServiceIds: [1, 2, 3] },
];

test('mergeIntoPackages: saç + sakal seçilince pakete çevrilir', () => {
  assert.deepEqual(mergeIntoPackages(SVC, [1, 2]), [10]);
  assert.deepEqual(mergeIntoPackages(SVC, [1]), [1]);
});

test('mergeIntoPackages: en büyük paket önce, fazla hizmet korunur', () => {
  assert.deepEqual(mergeIntoPackages(SVC, [3, 1, 2]), [11]);
  assert.deepEqual(mergeIntoPackages(SVC.filter((s) => s.id !== 11), [3, 1, 2]), [3, 10]);
});

test('mergeIntoPackages: paket pahalıysa ya da pasifse çevrilmez', () => {
  const pricey = SVC.map((s) => (s.id === 10 ? { ...s, price: 999 } : s)).filter((s) => s.id !== 11);
  assert.deepEqual(mergeIntoPackages(pricey, [1, 2]), [1, 2]);
  const off = SVC.map((s) => (s.id >= 10 ? { ...s, active: false } : s));
  assert.deepEqual(mergeIntoPackages(off, [1, 2]), [1, 2]);
});

import { upgradeOffers } from '../src/core/combo.ts';

const SVC2 = [
  { id: 1, name: 'Saç kesimi', price: 300, durationMinutes: 30 },
  { id: 2, name: 'Sakal', price: 150, durationMinutes: 15 },
  { id: 3, name: 'Fön', price: 150, durationMinutes: 15 },
  { id: 4, name: 'Cilt bakımı', price: 250, durationMinutes: 30 },
  { id: 10, name: 'Saç + sakal', price: 400, durationMinutes: 45, includesServiceIds: [1, 2] },
  { id: 11, name: 'Saç + sakal + fön', price: 500, durationMinutes: 60, includesServiceIds: [1, 2, 3] },
  { id: 12, name: 'Saç + sakal + cilt', price: 600, durationMinutes: 75, includesServiceIds: [1, 2, 4] },
  { id: 13, name: 'Saç + sakal + fön + cilt', price: 650, durationMinutes: 90, includesServiceIds: [1, 2, 3, 4] },
];

test('mergeIntoPackages: seçili paket + eksik parça → büyük paket', () => {
  assert.deepEqual(mergeIntoPackages(SVC2, [10, 3]), [11]);
  assert.deepEqual(mergeIntoPackages(SVC2, [10, 3, 4]), [13]);
});

test('upgradeOffers: saç + sakal paketine fön, cilt, ikisi birden önerilir', () => {
  const o = upgradeOffers(SVC2, [10]);
  assert.deepEqual(o.map((x) => x.addNames), ['Fön', 'Cilt bakımı', 'Fön + Cilt bakımı']);
  assert.deepEqual(o.map((x) => x.diff), [100, 200, 250]);
  assert.equal(o[0].separate, 150);
});

test('upgradeOffers: tek hizmette yalnız tek ekleme; personeli olmayan paket önerilmez; boş seçim', () => {
  assert.deepEqual(upgradeOffers(SVC2, [1]).map((x) => x.packageId), [10]);
  assert.deepEqual(upgradeOffers(SVC2, [10], (id) => id !== 11).map((x) => x.packageId), [12, 13]);
  assert.deepEqual(upgradeOffers(SVC2, []), []);
  assert.deepEqual(upgradeOffers(SVC2, [13]), []);
});

test('cleanPhoneInput: yabancı numarada baştaki 0 atılır, ülke kodu yazılırsa ülke seçilir', () => {
  const nl = COUNTRIES.find((c) => c.iso === 'NL')!;
  assert.equal(cleanPhoneInput(nl, '06 12345678'), '+31 612 345 678');
  assert.equal(cleanPhoneInput(TURKEY, '+31 6 12345678'), '+31 612 345 678');
  assert.equal(cleanPhoneInput(TURKEY, '0031612345678'), '+31 612 345 678');
  assert.equal(cleanPhoneInput(TURKEY, '0532 123 45 67'), '+90 532 123 45 67');
});
