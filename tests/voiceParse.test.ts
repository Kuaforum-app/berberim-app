/**
 * Sesle randevu ayrıştırıcısı (src/core/voiceParse.ts) kuralları.
 * Bugün Cumartesi 5 Aralık 2026 seçildi: hafta günü hesapları sabit kalsın.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseVoiceAppointment } from '../src/core/voiceParse.ts';

const TODAY = '2026-12-05'; // Cumartesi
const SERVICES = [
  { id: 1, name: 'Saç Tıraşı' },
  { id: 2, name: 'Sakal Tıraşı' },
  { id: 3, name: 'Saç + Sakal' },
  { id: 4, name: 'Boya' },
];
const STAFF = [
  { id: 9, fullName: 'Mehmet Yılmaz' },
  { id: 10, fullName: 'Ahmet Usta' },
];
const ctx = { today: TODAY, services: SERVICES, staff: STAFF };
/** Tek personelli işletme: "Ahmet Yılmaz" müşteri adı personel sanılmasın. */
const solo = { today: TODAY, services: SERVICES, staff: [{ id: 9, fullName: 'Mehmet Yılmaz' }] };
/** Paket hizmeti olmayan menü. */
const noCombo = { today: TODAY, services: SERVICES.filter((s) => s.id !== 3), staff: STAFF };
/** FE-263b: gerçek işletme personeli — personel eşlemesi müşteri adını yemesin. */
const shop = {
  today: TODAY,
  services: [...SERVICES, { id: 5, name: 'Cilt Bakımı' }],
  staff: [
    { id: 1, fullName: 'Ahmet Usta' },
    { id: 2, fullName: 'Mehmet Kaya' },
  ],
};

test('türkçe küçük harf ve şapka normalizasyonu: BÜYÜK yazılmış cümle de çözülür', () => {
  const r = parseVoiceAppointment('YARIN SAAT ÜÇTE AHMET YILMAZ SAÇ SAKAL', solo);
  assert.equal(r.date, '2026-12-06');
  assert.equal(r.time, '15:00');
  assert.equal(r.customerName, 'Ahmet Yılmaz');
  assert.deepEqual(r.serviceIds, [3]);
});

test('tarih: bugün / yarın / öbür gün / ertesi gün', () => {
  assert.equal(parseVoiceAppointment('bugün saat 10', ctx).date, TODAY);
  assert.equal(parseVoiceAppointment('yarın saat 10', ctx).date, '2026-12-06');
  assert.equal(parseVoiceAppointment('öbür gün saat 10', ctx).date, '2026-12-07');
  assert.equal(parseVoiceAppointment('ertesi gün saat 10', ctx).date, '2026-12-07');
});

test('tarih: hafta günü ekli hâliyle de bulunur, en yakın gelecek gün seçilir', () => {
  assert.equal(parseVoiceAppointment('cumaya saat 10', ctx).date, '2026-12-11');
  assert.equal(parseVoiceAppointment('pazartesiye saat 10', ctx).date, '2026-12-07');
  // Bugün cumartesi: "cumartesi" bugünü verir
  assert.equal(parseVoiceAppointment('cumartesi saat 10', ctx).date, TODAY);
});

test('tarih: "15 aralık" / "15 aralıkta" gün-ay olarak okunur', () => {
  assert.equal(parseVoiceAppointment('15 aralık saat 10', ctx).date, '2026-12-15');
  assert.equal(parseVoiceAppointment('15 aralıkta saat 10', ctx).date, '2026-12-15');
});

test('tarih yoksa date undefined (forma dokunulmaz)', () => {
  assert.equal(parseVoiceAppointment('saat 10 mehmete sakal', ctx).date, undefined);
});

test('saat: rakamla yazılmış biçimler', () => {
  assert.equal(parseVoiceAppointment('yarın 15:30', ctx).time, '15:30');
  assert.equal(parseVoiceAppointment('yarın 15.30', ctx).time, '15:30');
  assert.equal(parseVoiceAppointment('saat 10', ctx).time, '10:00');
  // 1-7 arası saatler öğleden sonra sayılır: berber 08-20 çalışır
  assert.equal(parseVoiceAppointment('3', ctx).time, '15:00');
});

test('saat: yazıyla sayı ve hâl ekleri', () => {
  assert.equal(parseVoiceAppointment("3'te", ctx).time, '15:00');
  assert.equal(parseVoiceAppointment('üçte', ctx).time, '15:00');
  assert.equal(parseVoiceAppointment('dörtte', ctx).time, '16:00');
  assert.equal(parseVoiceAppointment('on bir', ctx).time, '11:00');
  assert.equal(parseVoiceAppointment('saat on birde', ctx).time, '11:00');
});

test('saat: buçuk, yarım, çeyrek geçe / kala', () => {
  assert.equal(parseVoiceAppointment('3 buçuk', ctx).time, '15:30');
  assert.equal(parseVoiceAppointment('saat 10 yarım', ctx).time, '10:30');
  assert.equal(parseVoiceAppointment('üç çeyrek geçe', ctx).time, '15:15');
  assert.equal(parseVoiceAppointment('dört çeyrek kala', ctx).time, '15:45');
});

test('saat: sabah / öğleden sonra / akşam / öğlen', () => {
  assert.equal(parseVoiceAppointment('sabah 3', ctx).time, '03:00');
  assert.equal(parseVoiceAppointment('öğleden sonra 3', ctx).time, '15:00');
  assert.equal(parseVoiceAppointment('akşam 7', ctx).time, '19:00');
  assert.equal(parseVoiceAppointment('öğlen 12', ctx).time, '12:00');
});

test('hizmet: ek toleranslı bulanık eşleme', () => {
  assert.deepEqual(parseVoiceAppointment('sakal', ctx).serviceIds, [2]);
  assert.deepEqual(parseVoiceAppointment('sakal tıraşı', ctx).serviceIds, [2]);
  assert.deepEqual(parseVoiceAppointment('boya', ctx).serviceIds, [4]);
});

test('hizmet: "saç sakal" paket varsa tek hizmet, yoksa iki hizmet', () => {
  assert.deepEqual(parseVoiceAppointment('saç sakal', ctx).serviceIds, [3]);
  assert.deepEqual(parseVoiceAppointment('saç ve sakal', ctx).serviceIds, [3]);
  assert.deepEqual(parseVoiceAppointment('saç sakal', noCombo).serviceIds, [1, 2]);
});

test('personel: ilk ad ve hâl eki ("Mehmet\'e", "Ahmet ustaya")', () => {
  assert.equal(parseVoiceAppointment("mehmet'e sakal", ctx).staffId, 9);
  assert.equal(parseVoiceAppointment('ahmet ustaya sakal', ctx).staffId, 10);
  assert.equal(parseVoiceAppointment('sakal', ctx).staffId, undefined);
});

test('telefon: boşluklu söylenmiş 10-11 hane', () => {
  assert.equal(parseVoiceAppointment('0532 123 45 67', ctx).phone, '05321234567');
  assert.equal(parseVoiceAppointment('yarın 05321234567 sakal', ctx).phone, '05321234567');
  assert.equal(parseVoiceAppointment('saat 15:30', ctx).phone, undefined);
});

test('müşteri adı: başlık harfiyle, personel adına karışmadan', () => {
  assert.equal(parseVoiceAppointment('ahmet yılmaz saç', solo).customerName, 'Ahmet Yılmaz');
  assert.equal(parseVoiceAppointment("cumaya mehmet'e zeynep kaya boya", ctx).customerName, 'Zeynep Kaya');
});

test('tam cümle 1: yarın saat üçte ahmet yılmaz saç sakal', () => {
  const r = parseVoiceAppointment('yarın saat üçte ahmet yılmaz saç sakal', solo);
  assert.deepEqual(
    { date: r.date, time: r.time, serviceIds: r.serviceIds, customerName: r.customerName },
    { date: '2026-12-06', time: '15:00', serviceIds: [3], customerName: 'Ahmet Yılmaz' },
  );
});

test('tam cümle 2: cuma 10 buçuk mehmet\'e zeynep kaya boya', () => {
  const r = parseVoiceAppointment("cuma 10 buçuk mehmet'e zeynep kaya boya", ctx);
  assert.deepEqual(
    { date: r.date, time: r.time, serviceIds: r.serviceIds, staffId: r.staffId, customerName: r.customerName },
    { date: '2026-12-11', time: '10:30', serviceIds: [4], staffId: 9, customerName: 'Zeynep Kaya' },
  );
});

test('tam cümle 3: bugün akşam 7 can öztürk sakal 0532 123 45 67', () => {
  const r = parseVoiceAppointment('bugün akşam 7 can öztürk sakal 0532 123 45 67', ctx);
  assert.deepEqual(
    { date: r.date, time: r.time, serviceIds: r.serviceIds, customerName: r.customerName, phone: r.phone },
    { date: TODAY, time: '19:00', serviceIds: [2], customerName: 'Can Öztürk', phone: '05321234567' },
  );
});

test('FE-263b: yalın ilk ad personel değil — "ahmet yılmaz" müşteri adıdır', () => {
  const r = parseVoiceAppointment('yarın saat üçte ahmet yılmaz saç sakal', shop);
  assert.deepEqual(
    { date: r.date, time: r.time, serviceIds: r.serviceIds, staffId: r.staffId, customerName: r.customerName },
    { date: '2026-12-06', time: '15:00', serviceIds: [3], staffId: undefined, customerName: 'Ahmet Yılmaz' },
  );
});

test('FE-263b: "mehmet usta ile" personel; "oğuz kaan" müşteri', () => {
  const r = parseVoiceAppointment('12 aralık sabah 10 mehmet usta ile oğuz kaan cilt bakımı', shop);
  assert.deepEqual(
    { date: r.date, time: r.time, serviceIds: r.serviceIds, staffId: r.staffId, customerName: r.customerName },
    { date: '2026-12-12', time: '10:00', serviceIds: [5], staffId: 2, customerName: 'Oğuz Kaan' },
  );
});

test("FE-263b: ekli ad personel — \"ahmet'e ali veli\"", () => {
  const r = parseVoiceAppointment("pazartesi ahmet'e ali veli sakal", shop);
  assert.deepEqual(
    { date: r.date, serviceIds: r.serviceIds, staffId: r.staffId, customerName: r.customerName },
    { date: '2026-12-07', serviceIds: [2], staffId: 1, customerName: 'Ali Veli' },
  );
});

test('anlaşılmayan cümle: boş hizmet listesi, alanlar undefined', () => {
  const r = parseVoiceAppointment('', ctx);
  assert.deepEqual(r, { serviceIds: [] });
});
