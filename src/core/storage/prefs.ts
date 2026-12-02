import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Küçük cihaz tercihleri (ör. "hoş geldin ekranı görüldü"). Anahtar: harf, rakam, . - _
 * Hata olursa sessizce varsayılan döner; tercih kaybolsa da uygulama çalışır.
 */
const PREFIX = 'berberim_';

export async function getFlag(key: string): Promise<boolean> {
  try {
    const k = PREFIX + key;
    const v = Platform.OS === 'web' ? localStorage.getItem(k) : await SecureStore.getItemAsync(k);
    return v === '1';
  } catch {
    return false;
  }
}

export async function setFlag(key: string, value = true): Promise<void> {
  try {
    const k = PREFIX + key;
    if (Platform.OS === 'web') {
      if (value) localStorage.setItem(k, '1');
      else localStorage.removeItem(k);
    } else if (value) await SecureStore.setItemAsync(k, '1');
    else await SecureStore.deleteItemAsync(k);
  } catch {
    /* yoksay */
  }
}

export const welcomeKey = (staffId: number) => `welcome_${staffId}`;
export const qrSharedKey = (businessId: number) => `qr_shared_${businessId}`;
export const setupDoneKey = (businessId: number) => `setup_done_${businessId}`;
export const setupHiddenKey = (businessId: number) => `setup_hidden_${businessId}`;

/**
 * Bu kurulumun kalıcı kimliği (bildirim kaydında jetonun başka hesaba taşınmasını sınırlar, G-16).
 * İlk istekte bir kez üretilir; çıkışta SİLİNMEZ, yalnız uygulama kaldırılınca gider.
 */
let installationIdCache: string | null = null;

export async function getInstallationId(): Promise<string> {
  if (installationIdCache) return installationIdCache;
  const k = PREFIX + 'installation_id';
  try {
    const saved = Platform.OS === 'web' ? localStorage.getItem(k) : await SecureStore.getItemAsync(k);
    if (saved) return (installationIdCache = saved);
  } catch {
    /* okunamazsa yenisi üretilir */
  }
  const id = randomUuid();
  try {
    if (Platform.OS === 'web') localStorage.setItem(k, id);
    else await SecureStore.setItemAsync(k, id);
  } catch {
    /* saklanamazsa bu oturumda bellekteki kullanılır */
  }
  return (installationIdCache = id);
}

/** Rastgele UUID v4; güvenli rastgele kaynak varsa o, yoksa Math.random. */
function randomUuid(): string {
  const b = new Uint8Array(16);
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
