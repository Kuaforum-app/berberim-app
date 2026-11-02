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

  if (production) {
    for (const key of ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_WEB_URL']) {
      const value = process.env[key] ?? '';
      if (!/^https:\/\//.test(value) || value.includes('ALANADI')) {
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
