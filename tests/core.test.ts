/**
 * Telefon ve şifre kurallarının testleri. Bu dosya web (hadibakima-web) ve mobil (hadibakima-app)
 * depolarında BİREBİR AYNIDIR; test ettiği src/core/phone.ts ve password.ts de öyle.
 * Kurallar sunucudaki PhoneUtil / PasswordPolicy ile uyumlu olmalı: biri değişirse üçü birlikte değişir.
 *
 * Çalıştırma: npm test  (Node'un kendi test aracı; ek paket gerekmez)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { COUNTRIES, composePhone, displayPhone, formatNational, isValidPhoneValue, parsePhone, TURKEY } from '../src/core/phone.ts';
import { checkPassword } from '../src/core/password.ts';

const DE = COUNTRIES.find((c) => c.iso === 'DE')!;

test('telefon: TR numarası her yazılış biçiminden aynı haneye çözülür', () => {
  for (const v of ['5531804187', '05531804187', '0553 180 41 87', '+90 553 180 41 87', '0090 553 180 41 87']) {
    const p = parsePhone(v);
    assert.equal(p.country.iso, 'TR', v);
    assert.equal(p.digits, '5531804187', v);
  }
});

test('telefon: yabancı numara ülke koduna göre ayrılır', () => {
  const p = parsePhone('+49 151 23456789');
  assert.equal(p.country.iso, 'DE');
  assert.equal(p.digits, '15123456789');
});

test('telefon: sunucuya giden ve ekranda görünen biçim', () => {
  assert.equal(formatNational(TURKEY, '5531804187'), '553 180 41 87');
  assert.equal(composePhone(TURKEY, '553 180 41 87'), '+90 553 180 41 87');
  assert.equal(composePhone(TURKEY, ''), '');
  assert.equal(displayPhone('+90 553 180 41 87'), '0553 180 41 87');
  assert.equal(displayPhone('+49 15123456789'), '+49 151 234 567 89');
  assert.equal(displayPhone(null), '');
  assert.equal(composePhone(DE, '15123456789'), '+49 151 234 567 89');
});

test('telefon: geçerlilik — TR cep zorunlu, sabit hat yalnız izin verilince', () => {
  assert.equal(isValidPhoneValue('0553 180 41 87'), true);
  assert.equal(isValidPhoneValue('0212 555 12 34'), false);
  assert.equal(isValidPhoneValue('0212 555 12 34', { landline: true }), true);
  assert.equal(isValidPhoneValue('553 180 41'), false, 'eksik hane');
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
