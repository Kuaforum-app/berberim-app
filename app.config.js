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

  return {
    ...config,
    android: { ...config.android, usesCleartextTraffic: !production },
  };
};
