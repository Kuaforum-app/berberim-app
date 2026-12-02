# Yerelde Çalıştırma (Emülatör + Fiziksel Telefon)

Bu dosya, HadiBakıma işletme uygulamasını kendi bilgisayarında ayağa kaldırma adımlarını içerir.
Windows'ta uzun yol (260 karakter) sorunu çözülmüş haldedir; aşağıdaki ayarlar silinmemeli.

## Gereken üç servis

| Servis | Adres | Nasıl başlatılır |
|---|---|---|
| Veritabanı (PostgreSQL 17) | `localhost:5432` | **Windows servisi, kendi açılır.** Kapalıysa: `net start postgresql-berberim`. Kurulu değilse: `tools\veritabani-servis-kur.bat` (yönetici) |
| Backend (Spring Boot) | `http://localhost:8080` | `cd D:\Projeler\hadibakima\backend && mvnw.cmd -Dspring-boot.run.profiles=dev spring-boot:run` |
| Metro (JS paketleyici) | `http://192.168.1.34:8081` | `cd D:\Projeler\hadibakima\app && npx expo start --dev-client --host lan --port 8081` |

PostgreSQL 8 Kasım 2026'dan beri Windows servisi (`postgresql-berberim`, otomatik başlangıç).
Öncesinde konsoldan başlatılıyordu ve pencereyi kapatmak ya da Ctrl+C sunucuyu öldürüyordu.
Backend "Connection to localhost:5432 refused" derse `tools\durum.bat` ile servisin durumuna bak.

En kolay yol: her şeyi birden ayağa kaldırmak için `D:\Projeler\hadibakima\backend\tools\dogrula.bat` —
veritabanını kontrol eder, testleri koşar, backend ve PWA'yı açar.

## Örnek hesaplar (seed)

- İşletme sahibi: `owner@demo.com` / `123456`
- Çalışan: `mehmet@demo.com` / `123456`

## API adresi seçimi (ÖNEMLİ)

Uygulama sunucu adresini şu sırayla bulur (`src/core/config.ts`):

1. `EXPO_PUBLIC_API_URL` ortam değişkeni (varsa her şeyden önce gelir)
2. Metro'nun bildirdiği makine IP'si
3. Android emülatör için `10.0.2.2:8080`

**Emülatör + fiziksel telefon aynı anda çalışacaksa** Metro'yu LAN IP'si ile başlat;
bu adres ikisinde de geçerlidir:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.34:8080 \
EXPO_PUBLIC_WEB_URL=http://192.168.1.34:5173 \
npx expo start --dev-client --host lan --port 8081
```

Sadece emülatör kullanılacaksa `http://10.0.2.2:8080` de olur ama telefonda çalışmaz.
`localhost` ASLA kullanılmaz: emülatörün/telefonun kendi içindeki localhost'u gösterir.

## Emülatör

```bash
# Emülatörü aç
D:\Gelistirme\android\emulator\emulator.exe -avd Medium_Phone_API_36.1 -no-snapshot -gpu auto

# APK'yı kur (arm64 + x86_64 birlikte derlenmiş APK)
adb install -r -t D:\Projeler\hadibakima\app\android\app\build\outputs\apk\debug\app-debug.apk

# Dev client'ı Metro'ya bağla
adb shell am start -a android.intent.action.VIEW \
  -d "berberim://expo-development-client/?url=http%3A%2F%2F192.168.1.34%3A8081"
```

Emülatör 16 GB RAM'li makinede arka planda ağır uygulamalar (oyun, Docker VM) açıkken
kendiliğinden kapanabilir. RAM 1 GB'ın altına düşerse emülatör çöker.

## Fiziksel telefon

1. Telefonda **Geliştirici seçenekleri > USB ile hata ayıklama** açık olmalı.
2. Telefonu USB ile bağla, `adb devices` cihazı görmeli (ilk bağlantıda telefondaki izin penceresini onayla).
3. APK'yı kur:
   ```bash
   adb -s <SERIAL> install -r -t D:\Projeler\hadibakima\app\android\app\build\outputs\apk\debug\app-debug.apk
   ```
4. Telefon ve bilgisayar **aynı Wi-Fi'de** olmalı (API adresi `192.168.1.34:8080`).
   USB üzerinden Metro'yu köprülemek istersen:
   ```bash
   adb -s <SERIAL> reverse tcp:8081 tcp:8081
   ```
5. Uygulamayı aç; dev client açılış ekranında "Enter URL manually" ile
   `http://192.168.1.34:8081` gir (ya da yukarıdaki `am start` komutunu cihaz seri numarasıyla çalıştır).

APK'nın içinde hangi mimariler var kontrolü:

```bash
unzip -l D:\Projeler\hadibakima\app\android\app\build\outputs\apk\debug\app-debug.apk | grep -oE "lib/[a-z0-9_-]+/" | sort -u
```

`lib/arm64-v8a/` yoksa APK telefonda kurulmaz/çalışmaz — şu komutla derle:

```bash
cd D:\Projeler\hadibakima\app\android
./gradlew app:assembleDebug -x lint -x test -PreactNativeArchitectures=arm64-v8a,x86_64
```

## Windows uzun yol düzeltmesi (kalıcı olmalı)

New Architecture C++ nesne yolları 260 karakteri aşıyor; iki ayar birlikte gerekli:

1. `HKLM\SYSTEM\CurrentControlSet\Control\FileSystem\LongPathsEnabled = 1`
2. `android/gradle.properties` içinde `android.cmakeVersion=3.31.6`
   (SDK'nın varsayılan CMake 3.22.1'i Ninja 1.10.2 taşır ve uzun yolu desteklemez;
   3.31.6 içindeki Ninja 1.12.1 destekler.)

## Sık görülen hatalar

| Belirti | Sebep / çözüm |
|---|---|
| "Sunucuya ulaşılamadı" | Metro `localhost` ile başlatılmış; `EXPO_PUBLIC_API_URL` vererek yeniden başlat (`--clear` ile). |
| "Sunucu yanıt vermedi" | Backend kapalı ya da Docker/DB düşmüş; 8080 ve 5432'yi kontrol et. |
| `cmd: Can't find service: package` | Emülatörün system_server'ı çökmüş; emülatörü kapat-aç (`-wipe-data` gerekirse). |
| `ninja: error: mkdir(...)` | Uzun yol düzeltmesi (yukarıdaki iki ayar) eksik. |
| Emülatör kendiliğinden kapanıyor | RAM yetersiz; boş RAM kontrol et, emülatör RAM'ini 1280–2048 MB aralığında tut. |
