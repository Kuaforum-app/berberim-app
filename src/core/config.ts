import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Backend adresi. Öncelik sırası:
 *  1. EXPO_PUBLIC_API_URL ortam değişkeni (örn. canlıda https://api.alanadiniz.com)
 *  2. Web: sayfanın açıldığı bilgisayar + 8080
 *  3. Expo Go / geliştirme: Metro'nun çalıştığı bilgisayarın IP'si + 8080
 *     (telefon ve bilgisayar aynı Wi-Fi'deyse otomatik doğru adres bulunur)
 *  4. Android emülatör 10.0.2.2, diğerleri localhost
 */
function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `http://${window.location.hostname}:8080`;
  }
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:8080`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';
}

export const API_BASE_URL: string = resolveBaseUrl();

/**
 * Yapılandırma hatası (varsa uygulama açılışta açık bir ekran gösterir).
 *
 * Neden: `eas.json` içindeki yer tutucu adresle alınan bir APK açılıyor, her ekran boş kalıyor
 * ve kullanıcı "uygulama bozuk" sanıyordu. Adres geçersizse bunu adıyla söylemek gerekiyor.
 */
export const CONFIG_ERROR: string | null = (() => {
  if (API_BASE_URL.includes('ALANADI')) {
    return 'Sunucu adresi ayarlanmamış (yer tutucu "ALANADI"). Bu derleme yayına hazır değil.';
  }
  if (!/^https?:\/\/[^\s/]+/.test(API_BASE_URL)) {
    return `Sunucu adresi geçersiz: "${API_BASE_URL}". http:// ya da https:// ile başlamalı.`;
  }
  return null;
})();

/**
 * Müşteri PWA'sının adresi (yasal metin sayfaları için). Canlıda API ile aynı alan adındadır.
 * Geliştirmede backend 8080'de, PWA 5173'te çalışır.
 */
function resolveWebUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_WEB_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  return API_BASE_URL.replace(/:8080$/, ':5173');
}

export const WEB_BASE_URL: string = resolveWebUrl();
export const PRIVACY_URL = `${WEB_BASE_URL}/gizlilik`;
export const TERMS_URL = `${WEB_BASE_URL}/kullanim-kosullari`;

/**
 * Sunucunun verdiği müşteri sayfası linkini telefonda açılabilir hale getirir.
 * Geliştirmede sunucu "http://localhost:5173/b/..." verir; telefon/emülatörde localhost
 * kendisi olduğu için bilgisayarın adresiyle (WEB_BASE_URL) değiştirilir. Canlıda link aynen kalır.
 */
export function openableWebUrl(url: string): string {
  return url.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, WEB_BASE_URL);
}

/** iPhone'da paket, deneme ve Pro yazıları gösterilmez (App Store 3.1.1). Android'de değişiklik yok. */
export const SHOW_PLANS = Platform.OS !== 'ios';

/** Değerlendirmeler özelliği şimdilik rafa kaldırıldı; açmak için true yapın. */
export const SHOW_REVIEWS = false;
