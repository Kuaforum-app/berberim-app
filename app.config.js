const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');
const withAndroidWidget = require('./plugins/withAndroidWidget');

/**
 * app.json'un üstüne ortama göre ayar ekler.
 *  - Mağaza sürümü (EAS "production" profili): sunucu adresi https olmak ZORUNDA; verilmemişse build durur
 *    (yoksa uygulama müşterinin telefonunda bilgisayarını arar ve hiçbir şey çalışmaz).
 *  - Şifresiz http bağlantısı sadece geliştirme ve test sürümlerinde açıktır.
 * Adresler eas.json > build > production > env içinde verilir.
 */
module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const production = profile === 'production';

  // 1) Yer tutucu HİÇBİR profilde kabul edilmez. Kontrol yalnız "production" profilinde
  //    yapıldığında, profili görmeden alınan bir derleme (expo prebuild, yerel build, farklı
  //    profil adı) "ALANADI"ya bağlanan ve tek isteği geçmeyen bir APK üretiyordu.
  for (const key of ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_WEB_URL']) {
    const value = (process.env[key] ?? '').trim();
    if (value.includes('ALANADI')) {
      throw new Error(
        `${key} hâlâ yer tutucu ("${value}"). eas.json > build > ${profile || 'ilgili profil'} > env ` +
          'kısmına gerçek adresi yazın (örn. https://api.alanadiniz.com).',
      );
    }
  }

  // 2) Canlı sürüm https olmalı; http ile mağazaya çıkan uygulama Android'de engellenir.
  if (production) {
    for (const key of ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_WEB_URL']) {
      const value = process.env[key] ?? '';
      if (!/^https:\/\//.test(value)) {
        throw new Error(
          `${key} canlı sürüm için https:// ile başlayan gerçek adres olmalı (şu an: "${value}"). eas.json > build > production > env kısmını doldurun.`,
        );
      }
    }
  }

  // 3) Şifresiz http (cleartext). SDK 54+ itibarıyla app.json'daki
  //    `android.usesCleartextTraffic` ALANI YOK SAYILIYOR (derleme hata vermiyor, alan sessizce
  //    düşüyor) ve targetSdk >= 28 olduğu için Android tüm http:// isteklerini blokluyor:
  //    uygulama "Sunucuya ulaşılamadı" diyor. Tek çalışan yol expo-build-properties eklentisi.
  const plugins = (config.plugins ?? []).filter(
    (plugin) => !(Array.isArray(plugin) && plugin[0] === 'expo-build-properties'),
  );
  plugins.push([
    'expo-build-properties',
    { android: { usesCleartextTraffic: !production } },
  ]);

  // 4) Google / Apple ile giriş. Apple yetkisi (Sign in with Apple) iOS derlemesine her zaman eklenir.
  //    Google'ın iOS eklentisi istemci kimliğinden türeyen URL şemasını ister; kimlik verilmemişse
  //    eklenti hiç eklenmez (iPhone'da Google düğmesi de gizlenir). Android'de eklenti gerekmez.
  plugins.push('expo-apple-authentication');
  const googleIosClientId = (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '').trim();
  if (googleIosClientId) {
    const iosUrlScheme = `com.googleusercontent.apps.${googleIosClientId.replace(/\.apps\.googleusercontent\.com$/, '')}`;
    plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme }]);
  }

  // 4b) Android ana ekran widget'ı (expo prebuild'de silinmesin diye kalıcı eklenti).
  plugins.push(withAndroidWidget);

  // 5) Windows'ta 260 karakter yol sınırı: C++ derleme klasörünü kısa bir yere al (bkz. docs/YERELDE-CALISTIRMA.md).
  //    android/ klasörü üretilen bir klasör; elle yazılan satır `expo prebuild` ile siliniyordu, burada kalıcı.
  //    Yalnız Windows'ta: EAS bulut derlemesi (Linux) etkilenmez.
  if (process.platform === 'win32') {
    plugins.push((cfg) =>
      withAppBuildGradle(cfg, (mod) => {
        const line = '    externalNativeBuild { cmake { buildStagingDirectory = file("C:/hb") } }';
        if (!mod.modResults.contents.includes('buildStagingDirectory')) {
          mod.modResults.contents = mod.modResults.contents.replace(
            /(ndkVersion rootProject\.ext\.ndkVersion\r?\n)/,
            `$1${line}\n`,
          );
        }
        return mod;
      }),
    );
    // CMake 3.22.1'in Ninja'sı uzun yolu desteklemez; 3.31.6 destekler. gradle.properties de prebuild'de yeniden yazılır.
    plugins.push((cfg) =>
      withGradleProperties(cfg, (mod) => {
        if (!mod.modResults.some((p) => p.type === 'property' && p.key === 'android.cmakeVersion')) {
          mod.modResults.push({ type: 'property', key: 'android.cmakeVersion', value: '3.31.6' });
        }
        return mod;
      }),
    );
  }

  // 6) Yerel ağ izni yalnız geliştirmede gerekir; mağaza sürümünde "Geliştirme sırasında..." yazan izin kalmasın.
  const infoPlist = { ...config.ios?.infoPlist };
  if (production) {
    delete infoPlist.NSLocalNetworkUsageDescription;
    delete infoPlist.NSAppTransportSecurity;
  }

  return {
    ...config,
    ios: { ...config.ios, usesAppleSignIn: true, infoPlist },
    android: { ...config.android, usesCleartextTraffic: !production },
    plugins,
  };
};
