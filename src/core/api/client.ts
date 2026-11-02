import { API_BASE_URL } from '../config';

/**
 * API istemcisi — tüm HTTP isteklerinin tek geçiş noktası.
 * - Token bellekte tutulur (oturum açılınca setAuthToken ile verilir),
 * - 401 gelirse oturum sonlandırılır (setUnauthorizedHandler),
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
}

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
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

export async function request<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  const { body, form, auth = true } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) Object.assign(headers, authHeader());

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
  } catch {
    throw new ApiError('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.', 0);
  }

  const raw = await response.text();
  const data = raw.length > 0 ? safeParse(raw) : null;

  if (!response.ok) {
    if (response.status === 401 && auth) {
      unauthorizedHandler?.();
      throw new ApiError('Oturumunuz sona erdi, lütfen tekrar giriş yapın.', 401);
    }
    const obj = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
    const message =
      (obj && typeof obj.message === 'string' && obj.message) ||
      (typeof data === 'string' && data.trim()) ||
      `İşlem tamamlanamadı (${response.status}).`;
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
