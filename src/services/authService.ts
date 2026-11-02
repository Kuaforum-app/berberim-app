import { request } from '../core/api/client';
import type { AuthResponse, InvitePreview, JoinPayload, RegisterBusinessPayload } from '../models/types';

export function login(email: string, password: string): Promise<AuthResponse> {
  return request('POST', '/api/auth/login', { auth: false, body: { email: email.trim(), password } });
}

/** "İşletme hesabıyla kaydol": işletme + sahip hesabı açılır, 14 günlük deneme başlar, giriş yapılmış döner. */
export function registerBusiness(payload: RegisterBusinessPayload): Promise<AuthResponse> {
  return request('POST', '/api/auth/register-business', { auth: false, body: { ...payload, email: payload.email.trim() } });
}

/** Şifremi unuttum: kayıtlıysa e-postaya 6 haneli kod gider (cevap her durumda aynıdır). */
export function forgotPassword(email: string): Promise<void> {
  return request('POST', '/api/auth/forgot-password', { auth: false, body: { email: email.trim() } });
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

export function changePassword(oldPassword: string, newPassword: string): Promise<void> {
  return request('POST', '/api/auth/change-password', { body: { oldPassword, newPassword } });
}

/** Davet kodunu kontrol eder (giriş gerekmez). Geçersizse 404. */
export function getInvite(code: string): Promise<InvitePreview> {
  return request('GET', `/api/auth/invites/${encodeURIComponent(code.trim())}`, { auth: false });
}

/** Davet koduyla çalışan hesabı açar; giriş yapılmış döner. */
export function joinWithInvite(p: JoinPayload): Promise<AuthResponse> {
  return request('POST', '/api/auth/join', { auth: false, body: { ...p, email: p.email.trim() } });
}
