# Bugün ekranı: "Sıradaki" üstte (tasarım, kısa)

Tarih: 30 Kasım 2026 · Tuval: https://claude.ai/artifact/G6dhkYNXLDFiJQPLQA6686#artboard-Bugun1

## Niye
Uygulama açılınca ilk Bugün görünür. Personel (ve çoğu işletmede çalışan sahip) iş arasında telefona
bir saniye bakıp şunu anlamalı: **sıradaki kim, kaçta, ne iş, ne kadar sürecek** ve **ne zaman boşum**.
Karışık görünürse personel uygulamayı sevmez (kullanıcının asıl derdi).

## Hedefler / hedef dışı / başarısızlık
- Hedef: sıradaki iş en üstte, büyük; boş aralıklar hemen altında; akışta her satırda süre ("45 dk").
- Hedef dışı: saat ızgarası (Bugün 2 denendi, kullanıcı 1'i seçti); Takvim ekranı (ayrı iş, sonra);
  randevu saati değiştirme kuralı (ayrı iş, not alındı).
- Başarısızlık: ekran eskisinden kalabalık olursa, rakamlar sıradaki işin önüne geçerse.

## Yaklaşımlar
1. **Bugün'ü yeniden sırala (SEÇİLDİ):** yapı aynı, sıra ve vurgu değişir.
2. Bugün'e tüm gün saat ızgarası: tuvalde denendi, kullanıcı "burası için 1 daha iyi" dedi.
3. Sadece ekle (özet halkası üstte kalır): sıradaki iş halkanın arasında kaybolur.

## Ekran (yukarıdan aşağı)
1. Başlık (değişmez): logo, işletme adı, tarih, menü.
2. **SIRADAKİ şeridi** (açık turkuaz zemin, kutu gölgesiz): "SIRADAKİ · 10 DK SONRA" (başladıysa
   "ŞU AN · 20 DK KALDI"), büyük saat + müşteri adı, altında "Hizmet · 30 dk · 250 ₺" ve ara düğmesi
   (telefon varsa). Dokununca mevcut randevu işlemleri penceresi açılır.
   Sıradaki yoksa: "Bugün başka randevun yok" tek satır (şerit yok).
3. **BOŞ SAATLERİN:** bugünün kalan boş aralıkları küçük hap etiketlerle ("13:45–14:30"); en çok 4,
   fazlası "+2". Hiç yoksa satır gizli. Bugün kapalıysa "Bugün kapalı".
4. Mevcut uyarılar aynen: bekleyen istek bağlantısı, abonelik/deneme, kurulum kartı, profil satırı.
5. GÜNÜN AKIŞI: satırlar aynen, sağda fiyat yerine **süre** ("45 dk"); fiyat satırın alt yazısına iner.
6. EKİP (sahip, 2+ personel): aynen.
7. **Özet satırı** en altta, küçük tek satır: "%45 dolu · 6 randevu · 2.150 ₺ beklenen".
   Doluluk halkası ve 4 kutu kalkar.

## Kararlar (benim önerim, onayında düzelt)
- **Sıradaki ve boş saatler KİŞİNİN KENDİSİNİN:** personel kendi; sahip de çalıştığı için sahibin
  kendi randevuları (`staffId = session.staffId`). Akış sahipte eskisi gibi tüm işletmeyi gösterir.
- Sıradaki = bitişi henüz gelmemiş ilk ONAYLI randevu (bekleyen istek sıradaki sayılmaz; o zaten
  "N istek onay bekliyor" bağlantısında).
- Boş aralıklar: `GET /api/panel/availability?date=bugün&durationMinutes=15&staffId=kendi` → 15 dk
  adımlı başlangıçlar birleştirilip aralık yapılır (bitiş = son + 15). Şu andan önceki atılır.
  Backend değişikliği gerekmez. Ekrana dönüşte ve randevu değişince yenilenir.
- Süre metni: 60 → "60 dk", 90 → "1 sa 30 dk".

## Kurucuya kalan
Bileşen ayrımı, viewmodel'e eklenecek alanlar (`useToday` içine mi ayrı `useMyGaps` mı), boş
aralık birleştirme fonksiyonunun testi, karanlık temada şerit renkleri.
