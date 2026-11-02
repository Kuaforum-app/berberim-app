import { useState } from 'react';

import { errorMessage } from '../core/error';
import { ApiError } from '../core/api/client';
import { isValidPhone } from '../core/format';
import { checkPassword } from '../core/password';
import { useSession } from '../context/SessionContext';

export type AuthMode = 'login' | 'register';

export interface AuthFields {
  businessName: string;
  fullName: string;
  phone: string;
  email: string;
  password: string;
}

/** Giriş / "işletme hesabıyla kaydol" formunun durumu ve doğrulaması. */
export function useAuthForm() {
  const { signIn, register } = useSession();
  const [mode, setMode] = useState<AuthMode>('login');
  const [fields, setFields] = useState<AuthFields>({ businessName: '', fullName: '', phone: '', email: '', password: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof AuthFields, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof AuthFields) => (value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const switchMode = (m: AuthMode) => {
    setMode(m);
    setErrors({});
    setFormError(null);
  };

  function validate(): boolean {
    const e: Partial<Record<keyof AuthFields, string>> = {};
    if (!/^\S+@\S+\.\S+$/.test(fields.email.trim())) e.email = 'Geçerli bir e-posta girin.';
    if (mode === 'register') {
      const pw = checkPassword(fields.password);
      if (!pw.ok) e.password = pw.problem ?? 'Şifre yeterince güvenli değil.';
    } else if (!fields.password) e.password = 'Şifrenizi girin.';
    if (mode === 'register') {
      if (fields.businessName.trim().length < 2) e.businessName = 'İşletme adını girin.';
      if (fields.fullName.trim().length < 2) e.fullName = 'Adınızı ve soyadınızı girin.';
      if (!isValidPhone(fields.phone)) e.phone = 'Geçerli bir cep telefonu gir (ör. 553 180 41 87).';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    setFormError(null);
    if (!validate()) return;
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(fields.email, fields.password);
      } else {
        await register({
          businessName: fields.businessName.trim(),
          fullName: fields.fullName.trim(),
          email: fields.email.trim(),
          password: fields.password,
          phoneNumber: fields.phone.trim(),
        });
      }
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        const map: Record<string, keyof AuthFields> = { email: 'email', password: 'password', businessName: 'businessName', fullName: 'fullName', phoneNumber: 'phone' };
        const next: Partial<Record<keyof AuthFields, string>> = {};
        for (const [k, v] of Object.entries(err.fieldErrors)) if (map[k]) next[map[k]] = v;
        setErrors(next);
      }
      setFormError(err instanceof ApiError && err.status === 401 ? 'E-posta veya şifre hatalı.' : errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return { mode, switchMode, fields, set, errors, formError, busy, submit };
}
