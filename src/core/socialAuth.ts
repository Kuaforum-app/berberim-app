import { Platform } from 'react-native';

import type { SocialProvider } from '../models/types';

/**
 * Google / Apple ile giriş: telefondaki hesaptan kimlik jetonu (ID token) alır. Jetonu sunucu doğrular
 * (imza, uygulamamıza verildiği, süresi, doğrulanmış e-posta), uygulama yalnız taşır.
 *
 * Yerel modüller ancak yeni derlemede vardır (Expo Go'da ve eski geliştirme derlemesinde yok); bu yüzden
 * paketler ilk kullanımda yüklenir ve yoksa düğme hiç gösterilmez, uygulama açılışta çökmez.
 *
 * Ayar (eas.json > build > profil > env):
 *  - EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: Google Cloud'daki "Web application" OAuth istemci kimliği.
 *    Android'de jetonun alıcısı (aud) budur; sunucudaki GOOGLE_CLIENT_IDS listesinde olmalı.
 *  - EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: iOS OAuth istemci kimliği (iPhone'da Google için gerekli).
 * Apple'da alıcı paket kimliğidir (app.hadibakima.isletme); sunucudaki APPLE_AUDIENCES'te olmalı.
 */

const GOOGLE_WEB_CLIENT_ID = (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '').trim();
const GOOGLE_IOS_CLIENT_ID = (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '').trim();

/** Kullanıcı pencereyi kapattı; hata mesajı gösterilmez. */
export class SocialCancelled extends Error {
  constructor() {
    super('cancelled');
    this.name = 'SocialCancelled';
  }
}

export interface SocialToken {
  provider: SocialProvider;
  idToken: string;
  /** Sağlayıcının verdiği ad (Apple yalnız ilk girişte verir); kayıt formunu doldurmak için. */
  fullName: string | null;
}

function loadGoogle(): typeof import('@react-native-google-signin/google-signin') | null {
  try {
    return require('@react-native-google-signin/google-signin');
  } catch {
    return null;
  }
}

function loadApple(): typeof import('expo-apple-authentication') | null {
  try {
    return require('expo-apple-authentication');
  } catch {
    return null;
  }
}

let googleConfigured = false;

export function googleAvailable(): boolean {
  if (Platform.OS === 'web' || !GOOGLE_WEB_CLIENT_ID) return false;
  if (Platform.OS === 'ios' && !GOOGLE_IOS_CLIENT_ID) return false;
  return loadGoogle() !== null;
}

/** Apple ile giriş yalnız iPhone'da sunulur (App Store kuralı: Google varsa Apple da olmalı). */
export async function appleAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  const apple = loadApple();
  if (!apple) return false;
  try {
    return await apple.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function googleSignIn(): Promise<SocialToken> {
  const mod = loadGoogle();
  if (!mod) throw new Error('Google ile giriş bu sürümde yok; uygulamayı güncelleyin.');
  const { GoogleSignin, isCancelledResponse, isErrorWithCode, statusCodes } = mod;
  if (!googleConfigured) {
    GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID,
      iosClientId: GOOGLE_IOS_CLIENT_ID || undefined,
      scopes: ['email', 'profile'],
    });
    googleConfigured = true;
  }
  try {
    if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await GoogleSignin.signIn();
    if (isCancelledResponse(res)) throw new SocialCancelled();
    const idToken = res.data.idToken;
    // Bir sonraki girişte hesap seçici yine açılsın (telefonda birden çok işletme hesabı olabilir).
    GoogleSignin.signOut().catch(() => undefined);
    if (!idToken) throw new Error('Google girişi tamamlanamadı; tekrar deneyin.');
    return { provider: 'GOOGLE', idToken, fullName: res.data.user.name ?? null };
  } catch (e) {
    if (e instanceof SocialCancelled) throw e;
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED || e.code === statusCodes.IN_PROGRESS) throw new SocialCancelled();
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new Error('Bu telefonda Google Play Hizmetleri yok ya da güncel değil.');
    }
    throw e instanceof Error && e.message ? new Error(`Google girişi tamamlanamadı: ${e.message}`) : new Error('Google girişi tamamlanamadı; tekrar deneyin.');
  }
}

export async function appleSignIn(): Promise<SocialToken> {
  const apple = loadApple();
  if (!apple) throw new Error('Apple ile giriş bu sürümde yok; uygulamayı güncelleyin.');
  try {
    const cred = await apple.signInAsync({
      requestedScopes: [apple.AppleAuthenticationScope.FULL_NAME, apple.AppleAuthenticationScope.EMAIL],
    });
    if (!cred.identityToken) throw new Error('Apple girişi tamamlanamadı; tekrar deneyin.');
    const name = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ').trim();
    return { provider: 'APPLE', idToken: cred.identityToken, fullName: name || null };
  } catch (e: any) {
    if (e?.code === 'ERR_REQUEST_CANCELED') throw new SocialCancelled();
    throw e instanceof Error ? e : new Error('Apple girişi tamamlanamadı; tekrar deneyin.');
  }
}

/** Apple'ın kendi düğmesi (Apple yönergesi); yalnız iOS'ta ve modül varsa döner. */
export function appleButtonModule(): typeof import('expo-apple-authentication') | null {
  return Platform.OS === 'ios' ? loadApple() : null;
}
