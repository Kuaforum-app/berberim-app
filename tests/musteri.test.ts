import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  customerWhatsappMessage,
  isCustomerOverdue,
  overdueRecallMessage,
  overdueText,
  segmentMeta,
  visitIntervalText,
} from '../src/core/musteri.ts';

// --- segmentMeta ---

test('segmentMeta GUCLU', () => {
  assert.deepEqual(segmentMeta('GUCLU'), { label: 'Güçlü', tone: 'done' });
});

test('segmentMeta DUZENLI', () => {
  assert.deepEqual(segmentMeta('DUZENLI'), { label: 'Düzenli', tone: 'brand' });
});

test('segmentMeta GECIKMIS', () => {
  assert.deepEqual(segmentMeta('GECIKMIS'), { label: 'Gecikmiş', tone: 'warning' });
});

test('segmentMeta RISKLI', () => {
  assert.deepEqual(segmentMeta('RISKLI'), { label: 'Riskli', tone: 'danger' });
});

test('segmentMeta YENI', () => {
  assert.deepEqual(segmentMeta('YENI'), { label: 'Yeni', tone: 'neutral' });
});

test('segmentMeta bilinmeyen değer varsayılan Yeni', () => {
  assert.deepEqual(segmentMeta('BILINMEYEN'), { label: 'Yeni', tone: 'neutral' });
});

test('segmentMeta null varsayılan Yeni', () => {
  assert.deepEqual(segmentMeta(null), { label: 'Yeni', tone: 'neutral' });
});

// --- visitIntervalText ---

test('visitIntervalText null → null', () => {
  assert.equal(visitIntervalText(null), null);
});

test('visitIntervalText 0 → null', () => {
  assert.equal(visitIntervalText(0), null);
});

test('visitIntervalText negatif → null', () => {
  assert.equal(visitIntervalText(-5), null);
});

test('visitIntervalText 28 → "~28 günde bir"', () => {
  assert.equal(visitIntervalText(28), '~28 günde bir');
});

test('visitIntervalText yuvarlama', () => {
  assert.equal(visitIntervalText(27.6), '~28 günde bir');
});

// --- overdueText ---

test('overdueText pozitif gecikme', () => {
  assert.equal(overdueText(5), '5 gün gecikti');
});

test('overdueText sıfır', () => {
  assert.equal(overdueText(0), 'Bugün bekleniyor');
});

test('overdueText -3 gün içinde', () => {
  assert.equal(overdueText(-3), '3 gün içinde bekleniyor');
});

test('overdueText -7 sınır', () => {
  assert.equal(overdueText(-7), '7 gün içinde bekleniyor');
});

test('overdueText -15 + tarih → Beklenen', () => {
  const result = overdueText(-15, '2026-11-05');
  assert.ok(result!.startsWith('Beklenen: '));
  assert.ok(result!.includes('Kasım'));
});

test('overdueText -15 tarih yok → null', () => {
  assert.equal(overdueText(-15, null), null);
});

test('overdueText null → null', () => {
  assert.equal(overdueText(null), null);
});

// --- customerWhatsappMessage ---

test('customerWhatsappMessage işletme adıyla', () => {
  const msg = customerWhatsappMessage('Ayşe Yılmaz', 'Güzellik Salonu');
  assert.equal(msg, 'Merhaba Ayşe, Güzellik Salonu olarak yazıyoruz. Müsait olduğun bir gün için randevu oluşturmak istersen bize buradan yazabilirsin.');
});

test('customerWhatsappMessage işletme adı olmadan', () => {
  const msg = customerWhatsappMessage('Ayşe Yılmaz', null);
  assert.equal(msg, 'Merhaba Ayşe, Müsait olduğun bir gün için randevu oluşturmak istersen bize buradan yazabilirsin.');
});

test('customerWhatsappMessage reklam/kampanya/indirim içermez', () => {
  const msg = customerWhatsappMessage('Ali', 'Berber');
  assert.ok(!msg.includes('reklam'));
  assert.ok(!msg.includes('kampanya'));
  assert.ok(!msg.includes('indirim'));
});

// --- isCustomerOverdue ---

test('isCustomerOverdue gecikmiş gün veya segment', () => {
  assert.equal(isCustomerOverdue({ overdueDays: 5, segment: 'DUZENLI' }), true);
  assert.equal(isCustomerOverdue({ overdueDays: null, segment: 'GECIKMIS' }), true);
  assert.equal(isCustomerOverdue({ overdueDays: 0, segment: 'DUZENLI' }), false);
  assert.equal(isCustomerOverdue({ overdueDays: -3, segment: 'GUCLU' }), false);
});

// --- overdueRecallMessage ---

test('overdueRecallMessage işletme adı ve link ile', () => {
  const msg = overdueRecallMessage('Ayşe Yılmaz', 'Lale Güzellik', 'https://hadibakima.com/b/lale');
  assert.ok(msg.includes('Merhaba Ayşe'));
  assert.ok(msg.includes('Lale Güzellik olarak'));
  assert.ok(msg.includes('https://hadibakima.com/b/lale'));
});

test('overdueRecallMessage link olmadan', () => {
  const msg = overdueRecallMessage('Mehmet Kaya', 'Klas Kuaför', null);
  assert.ok(msg.includes('Merhaba Mehmet'));
  assert.ok(msg.includes('Klas Kuaför olarak'));
  assert.ok(!msg.includes('http'));
});

test('overdueRecallMessage reklam/kampanya/indirim/fırsat içermez', () => {
  const msg = overdueRecallMessage('Ali', 'Stüdyo', 'https://hadibakima.com/b/studyo').toLocaleLowerCase('tr');
  assert.ok(!msg.includes('reklam'));
  assert.ok(!msg.includes('kampanya'));
  assert.ok(!msg.includes('indirim'));
  assert.ok(!msg.includes('fırsat'));
});
