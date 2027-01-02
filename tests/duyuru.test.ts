import assert from 'node:assert/strict';
import test from 'node:test';

import {
  announcementAudienceLabel,
  announcementKindMeta,
  announcementProgressPercent,
  formatAnnouncementDate,
  isAnnouncementExpired,
  nextPendingRecipient,
  personalizeAnnouncementMessage,
} from '../src/core/duyuru.ts';
import type { AnnouncementRecipient } from '../src/models/types.ts';

const rec = (overrides: Partial<AnnouncementRecipient> = {}): AnnouncementRecipient => ({
  id: 1,
  customerName: 'Selin Yılmaz',
  customerPhone: '5321112233',
  status: 'PENDING',
  sentAt: null,
  ...overrides,
});

test('personalizeAnnouncementMessage: {ad} yer tutucusu ve varsayılan selamlama', () => {
  const withPlaceholder = personalizeAnnouncementMessage({
    message: 'Merhaba {ad}, bayramın 1. günü kapalıyız.',
    customerName: 'Selin Yılmaz',
    businessName: 'Jador Kuaför',
    bookingUrl: 'https://hadibakima.com/b/jador',
    includeLink: true,
  });
  assert.match(withPlaceholder, /Merhaba Selin, bayramın 1\. günü kapalıyız\./);
  assert.match(withPlaceholder, /Online randevu: https:\/\/hadibakima\.com\/b\/jador/);
  assert.match(withPlaceholder, /— Jador Kuaför/);

  const autoGreeting = personalizeAnnouncementMessage({
    message: 'Yarın 10:00-19:00 açığız.',
    customerName: 'Ali Demir',
    includeLink: false,
  });
  assert.equal(autoGreeting, 'Merhaba Ali,\nYarın 10:00-19:00 açığız.');
});

test('personalizeAnnouncementMessage: genel paylaşım (müşteri adı yok) başlığı ekler', () => {
  const text = personalizeAnnouncementMessage({
    title: 'Bayram Saatleri',
    message: 'Bayramın 1. günü kapalıyız.',
    businessName: 'Jador',
  });
  assert.match(text, /\*Bayram Saatleri\*/);
  assert.match(text, /Bayramın 1\. günü kapalıyız\./);
});

test('announcementProgressPercent ve nextPendingRecipient', () => {
  assert.equal(announcementProgressPercent(0, 0, 0), 0);
  assert.equal(announcementProgressPercent(2, 1, 4), 75);
  assert.equal(announcementProgressPercent(5, 2, 5), 100);

  const list = [
    rec({ id: 1, status: 'SENT' }),
    rec({ id: 2, status: 'SKIPPED' }),
    rec({ id: 3, customerName: 'Deniz Ak', status: 'PENDING' }),
  ];
  assert.equal(nextPendingRecipient(list)?.id, 3);
  assert.equal(nextPendingRecipient([rec({ id: 1, status: 'SENT' })]), null);
});

test('formatAnnouncementDate, isAnnouncementExpired ve etiketler', () => {
  assert.equal(formatAnnouncementDate('2027-01-09T12:00:00'), '9 Ocak 2027');
  assert.equal(formatAnnouncementDate(null), '');

  const now = new Date('2027-01-05T12:00:00');
  assert.equal(isAnnouncementExpired('2027-01-04T12:00:00', now), true);
  assert.equal(isAnnouncementExpired('2027-01-06T12:00:00', now), false);
  assert.equal(isAnnouncementExpired(null, now), false);

  assert.equal(announcementKindMeta('HOLIDAY').label, 'Tatil / Bayram');
  assert.equal(announcementAudienceLabel('UPCOMING'), 'Yaklaşan randevular');
});
