import { applyNewTokens, request } from '../core/api/client';
import type { AuthResponse, InvitePreview, JoinPayload, RegisterBusinessPayload, SocialAuthResponse, SocialProvider, SocialRegisterPayload } from '../models/types';

/** Sunucuda bu cihazın yenileme jetonunu iptal eder (çıkış). Hata yerel çıkışı durdurmaz; çağıran yakalar. */
export function logout(refreshToken: string): Promise<void> {
  return request('POST', '/api/auth/logout', { auth: false, body: { refreshToken } });
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return request('POST', '/api/auth/login', { auth: false, body: { email: email.trim(), password } });
}

/** "İşletme hesabıyla kaydol": işletme + sahip hesabı açılır, 30 günlük (1 ay) deneme başlar, giriş yapılmış döner. */
export function registerBusiness(payload: RegisterBusinessPayload): Promise<AuthResponse> {
  return request('POST', '/api/auth/register-business', { auth: false, body: { ...payload, email: payload.email.trim() } });
}

/** Google / Apple kimlik jetonuyla giriş. Hesap yoksa registrationRequired döner (hesap açılmaz). */
export function socialLogin(provider: SocialProvider, idToken: string): Promise<SocialAuthResponse> {
  return request('POST', '/api/auth/social', { auth: false, body: { provider, idToken } });
}

/** Google / Apple ile işletme hesabı açar (e-posta doğrulanmış sayılır, şifre sorulmaz); giriş yapılmış döner. */
export function socialRegister(payload: SocialRegisterPayload): Promise<AuthResponse> {
  return request('POST', '/api/auth/social/register', { auth: false, body: payload });
}

/** Şifremi unuttum: kayıtlıysa e-postaya 6 haneli kod gider (cevap her durumda aynıdır). */
export function forgotPassword(email: string): Promise<void> {
  return request('POST', '/api/auth/forgot-password', { auth: false, body: { email: email.trim() } });
}

/** Şifremi unuttum 2. adım: kodu harcamadan doğrular (204 doğru, 400 hatalı / süresi dolmuş). */
export function verifyResetCode(email: string, code: string): Promise<void> {
  return request('POST', '/api/auth/verify-reset-code', { auth: false, body: { email: email.trim(), code: code.trim() } });
}

export function resetPassword(email: string, code: string, newPassword: string): Promise<void> {
  return request('POST', '/api/auth/reset-password', { auth: false, body: { email: email.trim(), code: code.trim(), newPassword } });
}

/** Kayıttan sonra e-postaya gelen kodla doğrulama; güncel oturum bilgisini döner. */
export function verifyEmail(code: string): Promise<AuthResponse> {
  return request('POST', '/api/auth/verify-email', { body: { code: code.trim() } });
}

export function resendVerification(): Promise<void> {
  return request('POST', '/api/auth/resend-verification');
}

/**
 * Sifreyi degistirir. Sunucu sifre degisince diger cihazlardaki oturumlari kapatir ve bu cihaz icin
 * yeni jeton cifti doner; jetonlar hemen uygulanir, yoksa bu cihazin oturumu da dusserdi.
 * Eski sunucu govdesiz 204 doner: o durumda yapacak bir sey yok, cagri yine basarili sayilir.
 * Doner: diger cihazlarin oturumu gercekten kapatildiysa (sunucu yeni jeton gonderdiyse) true.
 */
export async function changePassword(oldPassword: string, newPassword: string): Promise<boolean> {
  const r = await request<Partial<AuthResponse> | null>('POST', '/api/auth/change-password', {
    body: { oldPassword, newPassword },
  });
  if (!r?.accessToken) return false;
  applyNewTokens(r.accessToken, r.refreshToken);
  return true;
}

/** Davet kodunu kontrol eder (giriş gerekmez). Geçersizse 404. */
export function getInvite(code: string): Promise<InvitePreview> {
  return request('GET', `/api/auth/invites/${encodeURIComponent(code.trim())}`, { auth: false });
}

/** Davet koduyla çalışan hesabı açar; giriş yapılmış döner. */
export function joinWithInvite(p: JoinPayload): Promise<AuthResponse> {
  return request('POST', '/api/auth/join', { auth: false, body: { ...p, email: p.email.trim() } });
}
