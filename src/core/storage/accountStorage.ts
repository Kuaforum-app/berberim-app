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

/** Kayıtlı hesabın yalnız jetonlarını günceller; hesap listede yoksa eklemez, sırayı değiştirmez. */
export async function updateAccountTokens(staffId: number, token: string, refreshToken: string | null): Promise<void> {
  const raw = await get(key(staffId));
  if (!raw) return;
  try {
    const s = JSON.parse(raw) as Session;
    await set(key(staffId), JSON.stringify({ ...s, token, refreshToken: refreshToken ?? s.refreshToken }));
  } catch {
    /* bozuk kayıt: dokunma */
  }
}

export async function forgetAccount(staffId: number): Promise<void> {
  const ids = (await readIndex()).filter((id) => id !== staffId);
  await set(key(staffId), null);
  await set(INDEX, JSON.stringify(ids));
}

/* ---------- Son giriş yapan profiller (çıkış yapınca kalır, token saklanmaz) ---------- */

export interface RecentProfile {
  staffId: number;
  fullName: string;
  businessName: string;
  role: 'OWNER' | 'STAFF';
  email: string | null;
  provider: 'PASSWORD' | 'GOOGLE' | 'APPLE';
}

const RECENT = 'berberim_recent_profiles';
const RECENT_MAX = 5;

async function readRecent(): Promise<RecentProfile[]> {
  try {
    const raw = await get(RECENT);
    const arr = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (p): p is RecentProfile =>
        typeof p?.staffId === 'number' &&
        typeof p?.fullName === 'string' &&
        typeof p?.businessName === 'string' &&
        (p.role === 'OWNER' || p.role === 'STAFF') &&
        (p.email === null || typeof p.email === 'string') &&
        (p.provider === 'PASSWORD' || p.provider === 'GOOGLE' || p.provider === 'APPLE')
    );
  } catch {
    return [];
  }
}

export async function listRecentProfiles(): Promise<RecentProfile[]> {
  return readRecent();
}

export async function saveRecentProfile(p: RecentProfile): Promise<void> {
  const list = await readRecent();
  const filtered = list.filter((x) => x.staffId !== p.staffId);
  filtered.unshift(p);
  const keep = filtered.slice(0, RECENT_MAX);
  await set(RECENT, JSON.stringify(keep));
}

export async function forgetRecentProfile(staffId: number): Promise<void> {
  const list = await readRecent();
  const filtered = list.filter((x) => x.staffId !== staffId);
  await set(RECENT, JSON.stringify(filtered));
}
