# Randevu saati değişikliği: müşteri onayı

Tarih: 30 Kasım 2026. Karar: kullanıcı "müşteri onaylasın", "herkes taşıyabilir, sınırsız".

## Sorun
Personel randevuyu müşteriye sormadan başka saate taşıyabiliyor. Müşteri ancak işletme WhatsApp'tan yazarsa ya da linke bakarsa öğreniyor.

## Kural
1. İşletme (sahip ya da personel) **telefonu olan** bir PENDING/CONFIRMED randevunun saatini değiştirmek isteyince bu bir **öneri** olur; saat hemen değişmez.
2. Öneri süresince **iki saat de tutulur**: eski saat randevunun, önerilen saat kimseye verilmez (müsaitlikte dolu görünür).
3. Müşteri randevu linkinden (`/r/:token`) **Kabul et** → saat (ve gerekirse personel) yeni değere geçer; **Eski saatte kalsın** → öneri silinir. İki durumda da işletmeye push + anlık bildirim.
4. Öneri **süresi**: eski ya da önerilen başlangıçtan (hangisi önceyse) 1 saat öncesine kadar. Dolunca öneri düşer, eski saat geçerli kalır, işletmeye "Müşteri yanıt vermedi" bildirimi.
5. İşletme öneriyi geri alabilir (Öneriyi iptal et). Öneri varken ikinci öneri yapılamaz (önce iptal).
6. **Telefonsuz randevu** (elle girilmiş, numara yok): müşteriye ulaşılamaz → bugünkü gibi doğrudan taşınır.
7. Müşteriye ulaşım yalnız WhatsApp (SMS/web push yok): öneri kaydedilince uygulama hazır mesajı (yeni saat + link) WhatsApp'ta açar.

## Backend (istek Berberim.md'de)
- Alanlar: `proposed_start_time`, `proposed_staff_id`, `proposed_at`, `proposal_expires_at` (Flyway).
- `PATCH /api/panel/appointments/{id}/reschedule`: telefon varsa öneri kaydeder (dönen randevuda `proposedStartTime` dolu), yoksa bugünkü gibi taşır.
- `DELETE /api/panel/appointments/{id}/proposal`: öneriyi iptal.
- Müsaitlik: önerilen aralık dolu sayılır.
- Herkese açık: `GET /api/public/appointments/{token}` yanıtına `proposedStartTime`, `proposedStaffName`, `proposalExpiresAt`; `POST .../{token}/proposal/accept` ve `.../proposal/decline`.
- Zamanlayıcı: süresi dolan öneriler düşer + bildirim. Bildirim kaydı türleri: `PROPOSAL_ACCEPTED`, `PROPOSAL_DECLINED`, `PROPOSAL_EXPIRED`.
- Kabulde çakışma (arada blok vb.) olursa 409 + "Bu saat artık uygun değil" ve öneri düşer.

## Mobil
- Taşıma penceresi: telefonlu randevuda düğme "Müşteriye öner", altında "Müşteri onaylayınca saat değişir". Başarıda WhatsApp hazır mesajı otomatik açılır (`proposalMessage`: yeni saat + `/r/` link).
- Randevu satırı/ızgara: öneri varsa mercan etiket "Yeni saat önerildi: Per 15:00 · yanıt bekleniyor"; randevu penceresinde "Öneriyi iptal et" ve "Müşteriye tekrar gönder" (WhatsApp).
- Izgarada önerilen saat soluk kesik kutu ("öneri · müşteri").
- Bildirimler ekranı yeni türleri gösterir.

## Web (`/r/:token`)
- Öneri varken üstte kart: "İşletme saati değiştirmek istiyor" eski → yeni saat (personel değiştiyse adı), son yanıt zamanı, **Kabul et** / **Eski saatte kalsın**. Sonrasında sayfa güncel randevuyu gösterir.

## Kapsam dışı
Müşteriye otomatik mesaj; müşterinin kendisinin saat değiştirmesi (bugünkü "Başka saat seç" akışı aynen).
