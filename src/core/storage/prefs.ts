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
