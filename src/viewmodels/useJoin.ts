import { useEffect, useState } from 'react';

import { useSession } from '../context/SessionContext';
import { ApiError } from '../core/api/client';
import { errorMessage } from '../core/error';
import { isValidPhone } from '../core/format';
import { checkPassword } from '../core/password';
import type { InvitePreview } from '../models/types';
import * as auth from '../services/authService';

/** "K7M42P" / "k7m 42p" → "K7M-42P" (yazarken otomatik tire). */
export function formatCode(raw: string): string {
  const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return c.length > 3 ? `${c.slice(0, 3)}-${c.slice(3)}` : c;
}

type Errors = Partial<Record<'code' | 'fullName' | 'email' | 'password' | 'phone', string>>;

/**
 * Davet koduyla katılma: önce kod kontrol edilir (hangi işletme?), sonra berber kendi bilgilerini yazar.
 * Başarılı olunca oturum açılır; hoş geldin ekranı ve profil kurulumu oradan devam eder.
 */
export function useJoin(initialCode?: string) {
  const { join } = useSession();
  const [code, setCodeRaw] = useState(formatCode(initialCode ?? ''));
  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [checking, setChecking] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const setCode = (v: string) => {
    setCodeRaw(formatCode(v));
    setErrors((e) => ({ ...e, code: undefined }));
  };

  async function check(c = code) {
    if (c.replace('-', '').length !== 6) {
      setErrors({ code: 'Kod 6 karakter olmalı (ör. K7M-42P).' });
      return;
    }
    setChecking(true);
    setErrors({});
    try {
      const p = await auth.getInvite(c);
      setInvite(p);
      if (p.fullName && !fullName) setFullName(p.fullName);
    } catch (e) {
      setErrors({ code: e instanceof ApiError && e.status === 404 ? e.message : errorMessage(e) });
    } finally {
      setChecking(false);
    }
  }

  // Linkten kodla gelindiyse hemen kontrol et
  useEffect(() => {
    if (initialCode && formatCode(initialCode).length === 7) void check(formatCode(initialCode));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit() {
    const e: Errors = {};
    if (fullName.trim().length < 2) e.fullName = 'Adını ve soyadını yaz.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Geçerli bir e-posta yaz.';
    const pw = checkPassword(password);
    if (!pw.ok) e.password = pw.problem ?? 'Şifre yeterince güvenli değil.';
    if (phone.trim() && !isValidPhone(phone)) e.phone = 'Telefon numarası geçersiz (ör. 553 180 41 87).';
    setErrors(e);
    setFormError(null);
    if (Object.keys(e).length || !invite) return;
    setBusy(true);
    try {
      await join({ code: invite.code, fullName: fullName.trim(), email: email.trim(), password, phoneNumber: phone.trim() || undefined });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        // Bu arada iptal edildi / kullanıldı
        setInvite(null);
        setErrors({ code: err.message });
      } else if (err instanceof ApiError && err.fieldErrors) {
        setErrors({ fullName: err.fieldErrors.fullName, email: err.fieldErrors.email, password: err.fieldErrors.password });
      } else setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return {
    code,
    setCode,
    check,
    checking,
    invite,
    reset: () => setInvite(null),
    fullName,
    setFullName,
    email,
    setEmail,
    phone,
    setPhone,
    password,
    setPassword,
    errors,
    formError,
    busy,
    submit,
  };
}
