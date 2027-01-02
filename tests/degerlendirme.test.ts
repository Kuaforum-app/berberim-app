import assert from 'node:assert/strict';
import test from 'node:test';

import {
  distributionPercent,
  filterReviews,
  formatRating,
  formatReviewDate,
  normalizeReply,
  reviewCounts,
} from '../src/core/degerlendirme.ts';
import type { ReviewItem } from '../src/models/types.ts';

const sample = (overrides: Partial<ReviewItem> = {}): ReviewItem => ({
  id: 1,
  appointmentId: 10,
  rating: 5,
  comment: 'Çok memnun kaldım',
  customerDisplayName: 'Selin Y.',
  staffName: 'Elif Arslan',
  serviceSummary: 'Kesim + Fön',
  ownerReply: null,
  ownerRepliedAt: null,
  createdAt: '2027-01-02T10:30:00',
  ...overrides,
});

test('formatRating: Türkçe virgül ve boş durum', () => {
  assert.equal(formatRating(4.86), '4,9');
  assert.equal(formatRating(5), '5,0');
  assert.equal(formatRating(null), '—');
  assert.equal(formatRating(0), '—');
});

test('distributionPercent: güvenli yüzde hesabı', () => {
  assert.equal(distributionPercent(3, 4), 75);
  assert.equal(distributionPercent(0, 4), 0);
  assert.equal(distributionPercent(2, 0), 0);
  assert.equal(distributionPercent(10, 5), 100);
});

test('formatReviewDate: bugün, dün, son hafta ve eski tarih', () => {
  const now = new Date(2027, 0, 10, 14, 0, 0);
  assert.equal(formatReviewDate('2027-01-10T09:00:00', now), 'Bugün');
  assert.equal(formatReviewDate('2027-01-09T18:30:00', now), 'Dün');
  assert.equal(formatReviewDate('2027-01-06T12:00:00', now), '4 gün önce');
  assert.equal(formatReviewDate('2026-12-20T12:00:00', now), '20 Aralık 2026');
});

test('filterReviews ve reviewCounts: yanıtsız ve düşük puan süzme', () => {
  const list = [
    sample({ id: 1, rating: 5, ownerReply: 'Teşekkürler' }),
    sample({ id: 2, rating: 4, ownerReply: null }),
    sample({ id: 3, rating: 2, ownerReply: '   ' }),
    sample({ id: 4, rating: 3, ownerReply: 'Üzgünüz' }),
  ];
  assert.deepEqual(reviewCounts(list), { all: 4, unreplied: 2, low: 2 });
  assert.deepEqual(filterReviews(list, 'ALL').map((r) => r.id), [1, 2, 3, 4]);
  assert.deepEqual(filterReviews(list, 'UNREPLIED').map((r) => r.id), [2, 3]);
  assert.deepEqual(filterReviews(list, 'LOW').map((r) => r.id), [3, 4]);
});

test('normalizeReply: boşluk temizler ve 500 karaktere sınırlar', () => {
  assert.equal(normalizeReply('   '), null);
  assert.equal(normalizeReply('  Teşekkürler!  '), 'Teşekkürler!');
  assert.equal(normalizeReply('a'.repeat(550))?.length, 500);
});
