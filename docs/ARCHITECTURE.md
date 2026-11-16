# Mimari — HadiBakıma İşletme Uygulaması (Expo / React Native)

İşletme sahibi ve personelin telefon uygulaması. Müşteri tarafı ayrı bir web sitesidir
(`hadibakima-web`); sunucu `berber-randevu-sistemi-BACKEND` (Spring Boot). API sözleşmesi
backend deposundaki `API.md`'dedir.

## Katmanlar: MVVM

```
VIEW        src/views, src/components   Yalnız çizer; kullanıcı eylemini ViewModel'e iletir.
VIEWMODEL   src/viewmodels (use... hook) Ekran durumu (yükleniyor/hata/veri) ve eylemler.
MODEL       src/services, src/models     API çağrıları ve veri tipleri. İş kuralı taşımaz.
ALTYAPI     src/core, src/context        HTTP istemcisi, depolama, tema, oturum, bildirim.
```

Kurallar:

1. **Ekran servis ya da `request` çağırmaz;** kendi `use...` hook'unu kullanır.
   Bilinen istisnalar (ViewModel'e taşınacak): `CalendarScreen`, `DeleteAccountScreen`, `StatsScreen`.
   `mediaUrl` / `authHeader` gibi saf yardımcılar ekrandan kullanılabilir.
2. **ViewModel JSX yazmaz.** Durum ve eylem döner.
3. **Tüm HTTP `src/core/api/client.ts` üzerinden geçer:** jeton ekleme, süresi dolunca
   yenileme, hata → `ApiError` dönüşümü tek yerde.
4. **Renkler ve ölçüler `src/core/theme.ts`'den gelir;** bileşene sabit renk yazılmaz.
   Ekranlar `useTheme()` / `makeStyles()` ile açık-koyu moda uyar.

## Klasörler

```
App.tsx                 Kök: tema, oturum, gezinme sağlayıcıları; yapılandırma hatası ekranı
src/
  core/
    api/client.ts       fetch sarmalayıcı, ApiError, jeton yenileme
    storage/            oturum, kayıtlı hesaplar, tercihler (SecureStore)
    config.ts           sunucu ve web adresi (EXPO_PUBLIC_* ortam değişkenleri)
    theme.ts            renk paleti (logo renkleri), boşluk, tipografi
    socialAuth.ts       Google / Apple ile giriş (yerel modüller yoksa düğme gizlenir)
    push.ts, live.ts    bildirim kaydı, canlı güncelleme (WebSocket)
    format.ts, hours.ts tarih / saat / para biçimleri
    phone.ts, password.ts  web'deki kopyalarıyla AYNI tutulur; backend kuralıyla uyumlu olmalı
  context/              SessionContext (oturum, çoklu hesap), ThemeContext, BadgeContext
  models/types.ts       backend cevaplarının TypeScript karşılıkları
  services/             authService, panelService, ownerService, publicService, deviceService, upload
  viewmodels/           ekran başına bir hook (useAuthForm, useCalendar, useManualAppointment, ...)
  views/
    auth/               giriş / kayıt, şifremi unuttum, davetle katıl
    onboarding/         hoş geldin, kurulum, müşteri sayfası önizleme
    today/              Bugün ekranı
    requests/           bekleyen istekler
    calendar/           takvim
    manual/             elle randevu, saat bloklama
    menu/               işletme profili, hizmetler, personel, istatistik, QR, profil, hesap silme
  components/           ortak parçalar (ui.tsx: Button, Field, StatusBadge ...)
  navigation/           RootNavigator (oturum kapısı + sekmeler), navigationRef
docs/                   bu belge, YERELDE-CALISTIRMA.md
```

## Veri akışı (örnek: isteği onaylama)

```
RequestsScreen (View)
  └─ onay düğmesi → useApprovalFlow (ViewModel)
       └─ panelService (Model)
            └─ request(...)            core/api/client → sunucu
```

## Yeni ekran eklerken

1. Tipleri `src/models/types.ts`'e, API çağrısını ilgili `src/services/*` dosyasına ekle.
2. `src/viewmodels/useX.ts` hook'unu yaz.
3. Ekranı `src/views/...` altına yaz; yalnız hook'u kullan.
4. Rotayı `src/navigation/RootNavigator.tsx`'e ekle.
5. `node node_modules/typescript/bin/tsc --noEmit` temiz olmalı.
