import { ApiError } from './api/client';

/** Yakalanan her hatayı kullanıcıya gösterilebilir tek bir metne çevirir. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error.trim()) return error;
  return 'Beklenmeyen bir hata oluştu.';
}
