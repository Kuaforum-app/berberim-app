/** planNoteText ve showsLiveNotice saf işlevlerinin birim testleri (src/core/plan.ts). */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { planNoteText, showsLiveNotice } from '../src/core/plan.ts';

// ---------- autoRenew undefined ve false → bugünkü metinler ----------

test('ücretli sahip 14 gün kaldı', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: 14, trial: false, isOwner: true }), 'Paketinin bitmesine 14 gün kaldı.');
});

test('ücretli sahip 1 gün kaldı', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: 1, trial: false, isOwner: true }), 'Paketinin bitmesine 1 gün kaldı.');
});

test('ücretli sahip 0 gün (bugün bitiyor)', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: 0, trial: false, isOwner: true }), 'Paketin bugün bitiyor.');
});

test('ücretli sahip 15 gün → null', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: 15, trial: false, isOwner: true }), null);
});

test('personel → null', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: 5, trial: false, isOwner: false }), null);
});

test('deneme 20 gün', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: 20, trial: true, isOwner: true }), 'Deneme süresi: 20 gün kaldı.');
});

test('deneme 0 gün (bugün bitiyor)', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: 0, trial: true, isOwner: true }), 'Deneme süren bugün bitiyor.');
});

test('daysLeft null → null', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: null, trial: false, isOwner: true }), null);
});

test('daysLeft -1 → null', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: -1, trial: false, isOwner: true }), null);
});

test('showPlans false → null', () => {
  assert.equal(planNoteText({ showPlans: false, daysLeft: 5, trial: true, isOwner: true }), null);
});

test('autoRenew false → bugünkü metin (ücretli sahip 3 gün)', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: 3, trial: false, isOwner: true, autoRenew: false }), 'Paketinin bitmesine 3 gün kaldı.');
});

// ---------- autoRenew true → null ----------

test('autoRenew true, deneme → null', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: 5, trial: true, isOwner: true, autoRenew: true }), null);
});

test('autoRenew true, ücretli sahip → null', () => {
  assert.equal(planNoteText({ showPlans: true, daysLeft: 3, trial: false, isOwner: true, autoRenew: true }), null);
});

// ---------- showsLiveNotice ----------

test('showsLiveNotice: showPlans true, SUBSCRIPTION → true', () => {
  assert.equal(showsLiveNotice('SUBSCRIPTION', true), true);
});

test('showsLiveNotice: showPlans false, SUBSCRIPTION → false', () => {
  assert.equal(showsLiveNotice('SUBSCRIPTION', false), false);
});

test('showsLiveNotice: showPlans false, REQUEST → true', () => {
  assert.equal(showsLiveNotice('REQUEST', false), true);
});

test('showsLiveNotice: showPlans false, undefined → true', () => {
  assert.equal(showsLiveNotice(undefined, false), true);
});
