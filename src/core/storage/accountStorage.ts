import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { Session } from '../../models/types';

/**
 * Bu telefonda giriş yapılmış hesaplar (hesap değiştirme için). Her hesap ayrı anahtarda tutulur
 * (şifreli kasada tek değer ~2 KB ile sınırlı). Şifre saklanmaz; sadece oturum anahtarı (token).
 */
const INDEX = 'berberim_accounts';
const MAX = 5;
const key = (staffId: number) => `berberim_account_${staffId}`;

async function get(k: string): Promise<string | null> {
  try {
    return Platform.OS === 'web' ? localStorage.getItem(k) : await SecureStore.getItemAsync(k);
  } catch {
    return null;
  }
}

async function set(k: string, v: string | null): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (v == null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } else if (v == null) await SecureStore.deleteItemAsync(k);
    else await SecureStore.setItemAsync(k, v);
  } catch {
    /* depolama yoksa hesap listesi tutulmaz */
  }
}

async function readIndex(): Promise<number[]> {
  try {
    const ids = JSON.parse((await get(INDEX)) ?? '[]');
    return Array.isArray(ids) ? ids.filter((x) => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

export async function listAccounts(): Promise<Session[]> {
  const ids = await readIndex();
  const out: Session[] = [];
  for (const id of ids) {
    const raw = await get(key(id));
    if (!raw) continue;
    try {
      const s = JSON.parse(raw) as Session;
      if (s?.token) out.push(s);
    } catch {
      /* bozuk kayıt atlanır */
    }
  }
  return out;
}

/** Hesabı listeye ekler / günceller; en son kullanılan en üstte. */
export async function rememberAccount(s: Session): Promise<void> {
  const ids = (await readIndex()).filter((id) => id !== s.staffId);
  ids.unshift(s.staffId);
  const keep = ids.slice(0, MAX);
  for (const old of ids.slice(MAX)) await set(key(old), null);
  await set(key(s.staffId), JSON.stringify(s));
  await set(INDEX, JSON.stringify(keep));
}

export async function forgetAccount(staffId: number): Promise<void> {
  const ids = (await readIndex()).filter((id) => id !== staffId);
  await set(key(staffId), null);
  await set(INDEX, JSON.stringify(ids));
}
