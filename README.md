# HadiBakıma — İşletme Uygulaması (Expo / React Native)

Berber ve kişisel bakım işletmeleri için mobil uygulama. İşletme kaydolur (14 gün deneme), profilini ve fotoğraf/videolarını yönetir,
müşterilerin QR/link ile gönderdiği **randevu isteklerini** onaylar (süreyi berber belirler), takvimini ve çalışanlarını yönetir.
Müşteri tarafı ayrı PWA'dır (`D:\Projeler\hadibakima\web`).

## Çalıştırma
1. Backend'i başlat (`tools\dogrula.bat` ya da `mvnw spring-boot:run`), port 8080.
2. `npm install`
3. `npx expo start` → telefonda **Expo Go** ile QR'ı okut (telefon ve bilgisayar aynı Wi‑Fi'de olmalı). Development build kurduysan `npx expo start --dev-client`.
   - API adresi otomatik bulunur (Expo'nun bilgisayar IP'si + :8080). Elle vermek için: `EXPO_PUBLIC_API_URL=http://192.168.x.x:8080`.
   - Windows güvenlik duvarı 8080'i engelliyorsa `tools\telefon-izni.bat` (backend klasöründe) ile izin ver.
4. Tarayıcıda hızlı bakış: `npx expo start --web`.

## Development build (Expo Go yerine uygulamanın kendi test sürümü)
Expo Go'da uzaktan bildirim ve `hadibakima://` linkleri çalışmaz. Gerçek cihaz/emülatör testi için bir kez development build kurulur
(`eas.json` hazır: `development` = test APK'sı, `preview` = test edenlere dağıtılacak APK, `production` = Google Play).

**1. Aşama — uygulamanın kendi sürümü** (D:\Projeler\hadibakima\app klasöründe terminal):
1. `npm i -g eas-cli` → `eas login` → `eas init` (Expo'da proje açılır, app.json'a `extra.eas.projectId` yazılır).
2. `npx expo install expo-dev-client`
3. `eas build --profile development --platform android` (bulutta ~10-15 dk). Bitince emülatör açıkken `eas build:run -p android --latest` APK'yı kurar.
4. `npx expo start --dev-client` → `a` ile emülatörde açılır. Kod değişiklikleri yine anında gelir; yeni yerel paket eklenmedikçe tekrar build gerekmez.

**2. Aşama — bildirimler (Firebase / FCM)**:
1. Firebase'de proje aç → Android uygulaması ekle, paket adı `app.hadibakima.isletme` → `google-services.json` indir, bu klasöre koy.
2. app.json'da `"android": { "googleServicesFile": "./google-services.json", ... }`.
3. Firebase > Proje ayarları > Hizmet hesapları > "Yeni özel anahtar oluştur" (JSON). `eas credentials` → Android → development → Google Service Account → FCM V1 → bu JSON'u yükle. **Bu anahtarı kimseyle paylaşma, git'e koyma** (.gitignore'da).
4. Tekrar `eas build --profile development --platform android` (google-services eklendiği için bir kez daha build gerekir).

## Google / Apple ile giriş

Giriş ekranındaki düğmeler yalnız yeni derlemede (development build / EAS) çalışır, Expo Go'da yoktur.
Kimlikler verilmezse düğmeler gizlenir, uygulama yine çalışır.

- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`: Google Cloud > OAuth istemcisi, türü **Web application**. Android'de jetonun alıcısı budur.
- `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`: türü **iOS** (paket kimliği `app.hadibakima.isletme`). Verilirse iOS URL şeması `app.config.js` içinde eklenir.
- Android için ayrıca türü **Android** olan istemci açılır (paket `app.hadibakima.isletme` + imza SHA-1'i; `eas credentials` gösterir). Bu kimlik uygulamaya yazılmaz.
- Apple ile giriş yalnız iPhone'da görünür; Apple Developer'da uygulamaya "Sign In with Apple" yetkisi açık olmalı.
- Sunucu: `GOOGLE_CLIENT_IDS` = web + iOS kimlikleri (virgülle), `APPLE_AUDIENCES` = `app.hadibakima.isletme`.

Bu değerler `eas.json > build > profil > env` içine yazılır.

## Mimari (MVVM)
`src/core` (tema, API istemcisi, depolama, biçimlendirme) · `src/models` (tipler) · `src/services` (sadece HTTP) ·
`src/context` (oturum, rozet) · `src/viewmodels` (kancalar: durum + iş kuralı) · `src/views` + `src/components` (sadece görünüm) · `src/navigation`.
Kural: View servisleri doğrudan çağırmaz; ViewModel kancası kullanır.

## Ekranlar
Giriş / işletme hesabıyla kaydol / davet koduyla katıl · Hoş geldin + kurulum (fotoğraflar, hizmetler, profil, önizleme) ·
Alt sekmeler: Bugün · İstekler · QR · Takvim · Profil · Sağ üstte ☰ menü: hesap değiştir, işletme profili, hizmetler, çalışanlar (davet), profilim, saat blokla.

Eski dosyalar için `SILINECEK_DOSYALAR.txt`.
