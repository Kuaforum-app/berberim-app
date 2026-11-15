# Mimari Dokümantasyonu — HadiBakıma (React Native)

Bu belge, uygulamanın nasıl katmanlandığını ve kodun neden bu şekilde
organize edildiğini açıklar. Amaç: yeni bir geliştiricinin (veya gelecekteki
senin) projeye hızlı uyum sağlaması.

## Kullanılan mimari: MVVM

Uygulama **MVVM** (Model–View–ViewModel) desenine göre katmanlara ayrılmıştır.
Amaç tek bir şeydir: **görünüm (UI) ile veri/iş mantığını birbirinden ayırmak.**

```
┌─────────────────────────────────────────────────────────────┐
│  VIEW (src/views, src/components)                            │
│  Yalnızca render eder. Kullanıcı etkileşimini ViewModel'e    │
│  iletir. Servise / depoya / fetch'e DOĞRUDAN erişmez.        │
├─────────────────────────────────────────────────────────────┤
│  VIEWMODEL (src/viewmodels)                                  │
│  Ekranın durumunu (loading/error/data) tutar, eylemleri      │
│  (login, book, cancel) yönetir. Servisleri çağırır.          │
├─────────────────────────────────────────────────────────────┤
│  MODEL (src/models, src/services)                            │
│  - models   : veri şekilleri (TypeScript tipleri)            │
│  - services : API çağrıları (veri erişimi)                   │
└─────────────────────────────────────────────────────────────┘
```

Kurallar:

1. **View, servisi import etmez.** Ekranlar yalnızca kendi ViewModel hook'unu
   (`use...ViewModel`) çağırır.
2. **ViewModel, UI bileşeni render etmez.** Durum ve eylem üretir; JSX yazmaz.
3. **Servis, iş mantığı taşımaz.** Yalnızca HTTP isteğini yapar, JSON'u döndürür.
4. Tüm API erişimi `src/core/api/client.ts` üzerinden akar (tek geçiş noktası).

## Klasör yapısı

```
mobile-app-rn/
├── App.tsx                      # Kök bileşen (SafeAreaProvider + StatusBar)
├── src/
│   ├── core/                    # Altyapı (ekranlardan bağımsız)
│   │   ├── api/
│   │   │   ├── config.ts        #   API temel adresi (değiştirilebilir sabit)
│   │   │   └── client.ts        #   fetch sarmalayıcı + ApiError + JWT başlığı
│   │   ├── storage/
│   │   │   └── tokenStorage.ts  #   JWT token (AsyncStorage)
│   │   ├── jwt.ts               #   JWT payload çözme + rol tespiti
│   │   ├── error.ts             #   Hata -> okunabilir mesaj yardımcısı
│   │   └── theme.ts             #   Renk / boşluk / tipografi
│   ├── models/
│   │   └── types.ts             # Backend DTO'larının TS karşılıkları + yardımcılar
│   ├── services/                # Veri erişimi (Model katmanı)
│   │   ├── authService.ts
│   │   ├── hairdresserService.ts
│   │   ├── saloonService.ts
│   │   └── appointmentService.ts
│   ├── viewmodels/              # ViewModel katmanı (custom hooks)
│   │   ├── useAuthViewModel.ts
│   │   ├── useExploreViewModel.ts
│   │   ├── useBarberViewModel.ts
│   │   ├── useAppointmentsViewModel.ts
│   │   ├── useFavoritesViewModel.ts
│   │   ├── useHairdresserAppointmentsViewModel.ts
│   │   ├── useStatsViewModel.ts
│   │   ├── useProfileViewModel.ts
│   │   └── useMapViewModel.ts
│   ├── views/                   # View katmanı (ekranlar)
│   │   ├── auth/AuthScreen.tsx
│   │   ├── explore/ExploreScreen.tsx
│   │   ├── explore/BarberScreen.tsx
│   │   ├── appointments/AppointmentsScreen.tsx
│   │   ├── appointments/HairdresserAppointmentsScreen.tsx
│   │   ├── favorites/FavoritesScreen.tsx
│   │   ├── stats/StatsScreen.tsx
│   │   ├── profile/ProfileScreen.tsx
│   │   └── map/MapScreen.tsx
│   ├── components/              # Yeniden kullanılabilir UI
│   │   ├── ui/                  #   Button, TextField, FeedbackViews
│   │   ├── BarberCard.tsx
│   │   ├── ServiceCard.tsx
│   │   └── AppointmentCard.tsx
│   └── navigation/
│       ├── types.ts             # Ekran parametre tipleri
│       └── RootNavigator.tsx    # Auth kapısı + rol bazlı sekmeler + stack
└── docs/ARCHITECTURE.md         # Bu belge
```

## Veri akışı (örnek: randevu alma)

```
BarberScreen (View)
  └─ "Randevu al" butonu
       └─ vm.book(serviceName, dateTime)          # useBarberViewModel
            └─ createAppointment(payload)         # appointmentService
                 └─ request('POST', ...)          # core/api/client
                      └─ fetch(base + path)       # HTTP
```

## ViewModel sözleşmesi

Her ViewModel hook'u şu kalıbı izler ve aynı alan adlarını kullanır:

- `loading`  : ilk yükleme sürerken `true`
- `refreshing`: pull-to-refresh sürerken `true`
- `error`    : yükleme hatası (mesaj metni) veya `null`
- `load` / `refresh`: veriyi yeniden çekmek için eylemler
- Eylem fonksiyonları (ör. `book`, `cancel`) başarısız olursa hatayı **fırlatır**;
  ekran `try/catch` ile yakalayıp `Alert` ile gösterir.

## Backend API eşlemesi

| Amaç | Metot & Uç | Rol |
| --- | --- | --- |
| Giriş | `POST /api/auth/login` | herkese açık |
| Müşteri kaydı | `POST /api/auth/register/customer` | herkese açık |
| Şifre değiştir | `POST /api/auth/change-password` | girişli |
| Berberler | `GET /api/v1/hairdressers` | herkese açık |
| Berber detayı | `GET /api/v1/hairdressers/{id}` | herkese açık |
| Berberin hizmetleri | `GET /api/v1/saloon-services/{id}` | CUSTOMER / HAIRDRESSER |
| Müsait saatler | `GET /api/v1/appointments/available-slots` | herkese açık |
| Randevu oluştur | `POST /api/v1/appointments/create-appointment` | CUSTOMER |
| Randevularım | `GET /api/v1/appointments/customer` | CUSTOMER |
| Randevu iptal | `DELETE /api/v1/appointments/customer/appointment/{id}` | CUSTOMER |
| Berber randevuları | `GET /api/v1/appointments/hairdresser` | HAIRDRESSER |
| Durum güncelle | `POST /api/v1/appointments/hairdresser/appointment/{id}` | HAIRDRESSER |
| İstatistikler | `GET /api/v1/appointments/hairdresser/stats` | HAIRDRESSER |
| Favoriler | `GET/POST/DELETE /api/v1/favorites...` | CUSTOMER |
| Kendi profili | `GET /api/v1/hairdressers/me` | HAIRDRESSER |
| Profil güncelle | `PUT /api/v1/hairdressers/profile` | HAIRDRESSER |

Kimlik doğrulama: girişte alınan JWT, `Authorization: Bearer <token>` başlığıyla
gönderilir (client.ts otomatik ekler).

## Yeni bir ekran eklerken

1. Gerekli tipleri `src/models/types.ts` içine ekle.
2. API çağrısını ilgili `src/services/*` dosyasına ekle.
3. `src/viewmodels/useXViewModel.ts` hook'unu yaz (durum + eylemler).
4. Ekranı `src/views/...` altına yaz; yalnızca hook'u kullan.
5. Gerekirse rotayı `src/navigation/types.ts` ve `RootNavigator.tsx` içine kaydet.
