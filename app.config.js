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

  return {
    ...config,
    android: { ...config.android, usesCleartextTraffic: !production },
    plugins,
  };
};
