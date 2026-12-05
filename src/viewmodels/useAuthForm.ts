import { useState } from 'react';

import { errorMessage } from '../core/error';
import { ApiError } from '../core/api/client';
import { isValidPhone } from '../core/format';
import { checkPassword } from '../core/password';
import { SocialCancelled, appleSignIn, googleSignIn } from '../core/socialAuth';
import { useSession } from '../context/SessionContext';
import type { RecentProfile } from '../core/storage/accountStorage';
import type { BusinessAudience, BusinessCategory, SocialProvider } from '../models/types';
import * as authService from '../services/authService';

export type AuthMode = 'login' | 'register';

export interface AuthFields {
  businessName: string;
  fullName: string;
  phone: string;
  email: string;
  password: string;
}

type ErrorKey = keyof AuthFields | 'category' | 'audience';

/** Google / Apple ile gelen ama henüz hesabı olmayan kişi: kayıt için işletme adı ve telefon sorulur. */
export interface PendingSocial {
  provider: SocialProvider;
  idToken: string;
  email: string | null;
}

/** Giriş / "işletme hesabıyla kaydol" formunun durumu ve doğrulaması. */
export function useAuthForm() {
  const { signIn, register, signInWith } = useSession();
  const [mode, setMode] = useState<AuthMode>('login');
  const [fields, setFields] = useState<AuthFields>({ businessName: '', fullName: '', phone: '', email: '', password: '' });
  const [errors, setErrors] = useState<Partial<Record<ErrorKey, string>>>({});
  // İşletme türü ve kitlesi: web'deki "Randevu al" listesi bunlara göre süzer; kayıtta zorunlu.
  const [category, setCategory] = useState<BusinessCategory | null>(null);
  const [audience, setAudience] = useState<BusinessAudience | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [socialBusy, setSocialBusy] = useState<SocialProvider | null>(null);
  const [social, setSocial] = useState<PendingSocial | null>(null);
  // Ad soyad sağlayıcıdan geldiyse formda tekrar sorulmaz
  const [socialNameFromProvider, setSocialNameFromProvider] = useState(false);
  // Seçilen son giriş profili
  const [picked, setPicked] = useState<RecentProfile | null>(null);

  const set = (key: keyof AuthFields) => (value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const pickCategory = (v: BusinessCategory) => {
    setCategory(v);
    setErrors((e) => ({ ...e, category: undefined }));
  };
  const pickAudience = (v: BusinessAudience) => {
    setAudience(v);
    setErrors((e) => ({ ...e, audience: undefined }));
  };

  const switchMode = (m: AuthMode) => {
    setMode(m);
    setErrors({});
    setFormError(null);
    setPicked(null);
  };

  function validate(): boolean {
    const e: Partial<Record<ErrorKey, string>> = {};
    const registering = social !== null || mode === 'register';
    if (!social) {
      if (!/^\S+@\S+\.\S+$/.test(fields.email.trim())) e.email = 'Geçerli bir e-posta girin.';
      if (mode === 'register') {
        const pw = checkPassword(fields.password);
        if (!pw.ok) e.password = pw.problem ?? 'Şifre yeterince güvenli değil.';
      } else if (!fields.password) e.password = 'Şifrenizi girin.';
    }
    if (registering) {
      if (fields.businessName.trim().length < 2) e.businessName = 'İşletme adını girin.';
      if (fields.fullName.trim().length < 2) e.fullName = 'Adınızı ve soyadınızı girin.';
      if (!isValidPhone(fields.phone)) e.phone = 'Geçerli bir cep telefonu gir (ör. 5XX XXX XX XX).';
      if (!category) e.category = 'İşletme türünü seç.';
      if (!audience) e.audience = 'Kime hizmet verdiğini seç.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function showError(err: unknown) {
    if (err instanceof ApiError && err.fieldErrors) {
      const map: Record<string, keyof AuthFields> = { email: 'email', password: 'password', businessName: 'businessName', fullName: 'fullName', phoneNumber: 'phone' };
      const next: Partial<Record<ErrorKey, string>> = {};
      for (const [k, v] of Object.entries(err.fieldErrors)) if (map[k]) next[map[k]] = v;
      setErrors(next);
    }
    const wrongCredentials = err instanceof ApiError && [400, 401, 403].includes(err.status) && !social && mode === 'login';
    // Kayıtlı profille girişte e-posta zaten doğru: yanlış olan şifredir, alanın altında söylenir
    if (wrongCredentials && picked) {
      setErrors({ password: 'Şifre hatalı.' });
      setFormError(null);
      return;
    }
    setFormError(err instanceof ApiError && err.status === 401 && !social ? 'E-posta veya şifre hatalı.' : errorMessage(err));
  }

  async function submit() {
    setFormError(null);
    if (!validate()) return;
    setBusy(true);
    try {
      if (social) {
        await signInWith(
          await authService.socialRegister({
            provider: social.provider,
            idToken: social.idToken,
            businessName: fields.businessName.trim(),
            fullName: fields.fullName.trim(),
            phoneNumber: fields.phone.trim(),
            category: category!,
            audience: audience!,
          }),
          social.provider,
        );
      } else if (mode === 'login') {
        await signIn(fields.email, fields.password);
      } else {
        await register({
          businessName: fields.businessName.trim(),
          fullName: fields.fullName.trim(),
          email: fields.email.trim(),
          password: fields.password,
          phoneNumber: fields.phone.trim(),
          category: category!,
          audience: audience!,
        });
      }
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Google / Apple düğmesi. Hesap varsa doğrudan girer; yoksa kayıt formuna geçer (yalnız işletme adı,
   * ad soyad ve telefon sorulur). Aynı e-postayla şifreli hesap varsa sunucu ikisini bağlayıp girer.
   */
  async function startSocial(provider: SocialProvider) {
    setFormError(null);
    setErrors({});
    setSocialBusy(provider);
    try {
      const token = provider === 'GOOGLE' ? await googleSignIn() : await appleSignIn();
      const res = await authService.socialLogin(provider, token.idToken);
      if (!res.registrationRequired && res.session) {
        await signInWith(res.session, provider);
        return;
      }
      const name = (res.fullName || token.fullName || '').trim();
      if (name) setFields((f) => ({ ...f, fullName: f.fullName.trim() ? f.fullName : name }));
      setSocialNameFromProvider(name.length >= 2);
      setSocial({ provider, idToken: token.idToken, email: res.email });
    } catch (err) {
      if (!(err instanceof SocialCancelled)) showError(err);
    } finally {
      setSocialBusy(null);
    }
  }

  function cancelSocial() {
    setSocial(null);
    setSocialNameFromProvider(false);
    setErrors({});
    setFormError(null);
  }

  function pickProfile(p: RecentProfile) {
    if (p.provider === 'PASSWORD') {
      setMode('login');
      setFields((f) => ({ ...f, email: p.email ?? '', password: '' }));
      setErrors({});
      setFormError(null);
      setPicked(p);
    } else {
      void startSocial(p.provider);
    }
  }

  function clearPicked() {
    setPicked(null);
    setFields((f) => ({ ...f, email: '', password: '' }));
    setErrors({});
    setFormError(null);
  }

  return { mode, switchMode, fields, set, errors, formError, busy, submit, social, socialNameFromProvider, socialBusy, startSocial, cancelSocial, category, audience, pickCategory, pickAudience, picked, pickProfile, clearPicked };
}
