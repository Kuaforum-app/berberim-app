import { API_BASE_URL } from '../config';
import type { AuthResponse } from '../../models/types';

/**
 * API istemcisi — tüm HTTP isteklerinin tek geçiş noktası.
 * - Token bellekte tutulur (oturum açılınca setAuthToken ile verilir),
 * - 401 gelirse refresh token ile yenileme dener (tek uçuşlu kuyruk), başarısız olursa oturum sonlandırılır,
 * - Hatalar okunabilir bir ApiError'a çevrilir.
 */

export class ApiError extends Error {
  /** HTTP durum kodu; ağ hatasında 0. */
  readonly status: number;
  /** 400 doğrulama hatalarında alan bazlı mesajlar. */
  readonly fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RequestOptions {
  body?: unknown;
  /** Çok parçalı yükleme (fotoğraf/video). Content-Type'ı fetch kendisi belirler. */
  form?: FormData;
  /** false ise Authorization başlığı eklenmez (giriş/kayıt). */
  auth?: boolean;
  /** Milisaniye. Verilmezse normal istek 20 sn, yükleme 120 sn. */
  timeoutMs?: number;
}

/** Normal istek: sunucu bu sürede yanıt vermezse iptal (ekran "yükleniyor"da kilitlenmesin). */
const TIMEOUT_MS = 20000;
/** Yükleme: fotoğraf/video yavaş bağlantıda uzun sürebilir. */
const UPLOAD_TIMEOUT_MS = 120000;

let authToken: string | null = null;
let refreshToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;
/** Jeton yenilendiğinde çağrılır: oturum sahibi yeni jetonları cihaza yazsın. */
let tokensRefreshedHandler: ((accessToken: string, refreshToken: string | null, fresh?: AuthResponse, stale?: boolean) => void) | null = null;

/** Refresh token yenileme sırasında birden fazla istek gelirse tek istek atıp diğerlerini bekletir (single-flight). */
let refreshPromise: Promise<string> | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function setRefreshToken(token: string | null): void {
  refreshToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

/** Oturum sahibi, yenilenen jetonları kalıcı hâle getirmek için buraya kanca takar. */
export function setTokensRefreshedHandler(
  handler: ((accessToken: string, refreshToken: string | null, fresh?: AuthResponse, stale?: boolean) => void) | null,
): void {
  tokensRefreshedHandler = handler;
}

/**
 * Sunucudan jeton cifti donen bir islem sonrasi (ornegin sifre degistirme) yeni jetonlari uygular:
 * bellege yazar ve oturum sahibine haber verir, boylece cihaza da kaydedilir.
 * Yenileme akisiyla ayni yolu kullanir.
 */
export function applyNewTokens(accessToken: string, newRefreshToken?: string | null): void {
  setAuthToken(accessToken);
  if (newRefreshToken) setRefreshToken(newRefreshToken);
  tokensRefreshedHandler?.(accessToken, newRefreshToken ?? refreshToken);
}

export function authHeader(): Record<string, string> {
  return authToken ? { Authorization: `Bearer ${authToken}` } : {};
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Sunucu yenileme jetonunu reddetti (süresi doldu, iptal edildi): oturum gerçekten bitti. */
class SessionExpired extends Error {}

/**
 * Access token'ı refresh token ile yeniler. Başarılı olursa yeni access token döner.
 * Yalnız sunucu jetonu reddederse (400/401/403) SessionExpired fırlatır; ağ hatası, zaman aşımı,
 * 429 ve 5xx geçici sayılır (ApiError) — oturum kapanmaz.
 */
async function doRefresh(): Promise<string> {
  if (!refreshToken) throw new SessionExpired('Refresh token yok');
  const used = refreshToken;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: used }),
        signal: ctrl.signal,
      });
    } catch {
      throw new ApiError('Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.', 0);
    }
    const raw = await response.text();
    const data = raw.length > 0 ? safeParse(raw) : null;
    // Yenileme sürerken hesap değişti: yanıt eski hesabın. Yeni hesabın jetonlarına dokunma, onu oturumdan atma;
    // eski hesabın yeni jetonları kendi kaydına yazılsın (stale), yoksa ona dönünce yeniden giriş ister.
    if (refreshToken !== used) {
      const old = response.ok ? (data as AuthResponse | null) : null;
      if (old?.accessToken) tokensRefreshedHandler?.(old.accessToken, old.refreshToken ?? null, old, true);
      throw new ApiError('Hesap değişti, tekrar dene.', 0);
    }
    if (!response.ok) {
      const msg = data && typeof data === 'object' && 'message' in data ? String(data.message) : 'Token yenilenemedi';
      if (response.status === 400 || response.status === 401 || response.status === 403) throw new SessionExpired(msg);
      throw new ApiError(msg, response.status);
    }
    const obj = data as { accessToken: string; refreshToken?: string };
    if (!obj.accessToken) throw new SessionExpired('Yeni access token alınamadı');
    setAuthToken(obj.accessToken);
    if (obj.refreshToken) setRefreshToken(obj.refreshToken);
    // Oturum sahibi yeni jetonları cihaza yazsın (uygulama yeniden açıldığında taze jeton kullanılsın)
    tokensRefreshedHandler?.(obj.accessToken, obj.refreshToken ?? refreshToken, data as AuthResponse);
    return obj.accessToken;
  } finally {
    clearTimeout(timer);
  }
}

/** Tek uçuşlu refresh: aynı anda birden fazla 401 gelirse yalnız biri yeniler, diğerleri sonucu bekler. */
async function getValidAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = doRefresh().finally(() => { refreshPromise = null; });
  return refreshPromise;
}

/** Uygulama açılınca / öne gelince oturumu sunucuyla eşitler (abonelik, deneme, kurulum; sunucuda son görülme). Hata olursa sessiz: sıradaki gerçek istek 401’i zaten işler. */
export async function syncSession(): Promise<void> {
  if (!refreshToken) return;
  try {
    await getValidAccessToken();
  } catch {
    /* sessiz */
  }
}

export async function request<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  const { body, form, auth = true, timeoutMs } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) Object.assign(headers, authHeader());

  const limit = timeoutMs ?? (form ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), limit);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
      signal: ctrl.signal,
    });
  } catch (e) {
    const timedOut = e instanceof Error && e.name === 'AbortError';
    throw new ApiError(
      timedOut
        ? 'Sunucu yanıt vermedi. Bağlantını kontrol edip tekrar dene.'
        : 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.',
      0,
    );
  } finally {
    clearTimeout(timer);
  }

  const raw = await response.text();
  const data = raw.length > 0 ? safeParse(raw) : null;

  if (!response.ok) {
    if (response.status === 401 && auth) {
      // Access token süresi dolmuş: refresh token ile yenilemeyi dene.
      // Oturum YALNIZ yenileme başarısızsa kapanır; tekrar isteğin kendi hatası (400 "saat dolu",
      // 5xx, zaman aşımı) olduğu gibi kullanıcıya gösterilir.
      try {
        await getValidAccessToken();
      } catch (e) {
        // Ağ hatası / 429 / 5xx: oturum kapanmaz, hata olduğu gibi gösterilir; sonraki istek yeniden dener
        if (!(e instanceof SessionExpired)) throw e;
        unauthorizedHandler?.();
        throw new ApiError('Oturumun sona erdi. Tekrar giriş yap.', 401);
      }
      // Yenileme başarılı: aynı isteği yeni token ile tekrar et
      {
        const retryHeaders: Record<string, string> = {};
        if (body !== undefined) retryHeaders['Content-Type'] = 'application/json';
        Object.assign(retryHeaders, authHeader());
        const retryCtrl = new AbortController();
        const retryTimer = setTimeout(() => retryCtrl.abort(), limit);
        try {
          let retryResponse: Response;
          try {
            retryResponse = await fetch(`${API_BASE_URL}${path}`, {
              method,
              headers: retryHeaders,
              body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
              signal: retryCtrl.signal,
            });
          } catch (e) {
            const timedOut = e instanceof Error && e.name === 'AbortError';
            throw new ApiError(
              timedOut ? 'Sunucu yanıt vermedi. Bağlantını kontrol edip tekrar dene.' : 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.',
              0,
            );
          }
          const retryRaw = await retryResponse.text();
          const retryData = retryRaw.length > 0 ? safeParse(retryRaw) : null;
          if (!retryResponse.ok) {
            if (retryResponse.status === 401) {
              unauthorizedHandler?.();
              throw new ApiError('Oturumun sona erdi. Tekrar giriş yap.', 401);
            }
            const obj = retryData && typeof retryData === 'object' ? (retryData as Record<string, unknown>) : null;
            const message = (obj && typeof obj.message === 'string' && obj.message) || (typeof retryData === 'string' && retryData.trim()) || `İşlem tamamlanamadı (${retryResponse.status}).`;
            const fields = obj && obj.fieldErrors && typeof obj.fieldErrors === 'object' ? (obj.fieldErrors as Record<string, string>) : undefined;
            throw new ApiError(message, retryResponse.status, fields);
          }
          return retryData as T;
        } finally {
          clearTimeout(retryTimer);
        }
      }
    }
    const obj = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
    const message = (obj && typeof obj.message === 'string' && obj.message) || (typeof data === 'string' && data.trim()) || `İşlem tamamlanamadı (${response.status}).`;
    const fields = obj && obj.fieldErrors && typeof obj.fieldErrors === 'object' ? (obj.fieldErrors as Record<string, string>) : undefined;
    throw new ApiError(message, response.status, fields);
  }
  return data as T;
}

/** Backend'e yüklenen dosyalar "/uploads/..." döner; tam adrese çevirir. Dış bağlantılar olduğu gibi kalır. */
export function mediaUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  return url.startsWith('/') ? `${API_BASE_URL}${url}` : url;
}
