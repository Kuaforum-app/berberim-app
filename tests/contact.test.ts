import { test } from 'node:test';
import assert from 'node:assert/strict';

import { extractContactChoice } from '../src/core/contact.ts';

test('extractContactChoice TR numarasını biçimlendirir ve adı alır', () => {
  const res = extractContactChoice({
    fullName: 'Ayşe Yılmaz',
    phones: [{ label: 'mobile', number: '0532 123 45 67' }],
  });
  assert.deepEqual(res, { name: 'Ayşe Yılmaz', phone: '+90 532 123 45 67' });
});

test('extractContactChoice fullName yoksa givenName + familyName birleştirir', () => {
  const res = extractContactChoice({
    fullName: null,
    givenName: 'Mehmet',
    familyName: 'Kaya',
    phones: [{ number: '+90 (555) 987-65-43' }],
  });
  assert.deepEqual(res, { name: 'Mehmet Kaya', phone: '+90 555 987 65 43' });
});

test('extractContactChoice sabit hat yerine geçerli cep numarasını öncelikler', () => {
  const res = extractContactChoice({
    fullName: 'Can Demir',
    phones: [
      { label: 'work', number: '0216 333 44 55' },
      { label: 'home', number: '0533 111 22 33' },
      { label: 'mobile', number: '0532 444 55 66' },
    ],
  });
  assert.deepEqual(res, { name: 'Can Demir', phone: '+90 532 444 55 66' });
});

test('extractContactChoice yabancı ülke kodunu korur', () => {
  const res = extractContactChoice({
    fullName: 'Hans Weber',
    phones: [{ label: 'mobile', number: '+49 151 23456789' }],
  });
  assert.equal(res.name, 'Hans Weber');
  assert.ok(res.phone.startsWith('+49 '));
});

test('extractContactChoice telefon yoksa boş döner', () => {
  assert.deepEqual(extractContactChoice({ fullName: 'Sadece Ad', phones: [] }), {
    name: 'Sadece Ad',
    phone: '',
  });
  assert.deepEqual(extractContactChoice(null), { name: '', phone: '' });
});
