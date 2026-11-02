import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Oturum bilgisinin (token + özet profil) cihazda saklanması.
 * Telefonda şifreli anahtar kasası (Keychain / Keystore) kullanılır; web önizlemede localStorage.
 */
const KEY = 'berberim_session';

export async function saveSession(json: string): Promise<void> {
  try {
    if (Platform.OS === 'web') localStorage.setItem(KEY, json);
    else await SecureStore.setItemAsync(KEY, json);
  } catch {
    /* depolama kullanılamıyor: oturum sadece bellekte kalır */
  }
}

export async function readSession(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') return localStorage.getItem(KEY);
    return await SecureStore.getItemAsync(KEY);
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  try {
    if (Platform.OS === 'web') localStorage.removeItem(KEY);
    else await SecureStore.deleteItemAsync(KEY);
  } catch {
    /* yoksay */
  }
}
