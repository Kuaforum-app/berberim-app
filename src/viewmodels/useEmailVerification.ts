import { useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { errorMessage } from '../core/error';
import * as auth from '../services/authService';

/**
 * Uygulamadan kaydolan sahip e-postasını doğrulayana kadar müşteri sayfası kapalıdır.
 * Kayıttan sonraki doğrulama ekranı (VerifyEmailScreen) bu kancayı kullanır.
 */
export function useEmailVerification() {
  const { session, patchSession } = useSession();
  const { bump } = useBadge();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const needed = !!session && !session.emailVerified;

  /** c: kutular dolunca gelen kod (state henüz güncellenmemiş olabilir). */
  async function verify(c: string = code) {
    setError(null);
    setInfo(null);
    if (!/^\d{6}$/.test(c)) {
      setError('E-postadaki 6 haneli kodu gir.');
      return;
    }
    setBusy(true);
    try {
      const r = await auth.verifyEmail(c);
      patchSession({ emailVerified: r.emailVerified, businessPublished: r.businessPublished ?? true });
      setCode('');
      bump();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await auth.resendVerification();
      setInfo('Yeni kod gönderildi. İstenmeyen klasörüne de bak.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return {
    needed,
    code,
    setCode: (v: string) => setCode(v.replace(/\D/g, '').slice(0, 6)),
    busy,
    error,
    info,
    verify,
    resend,
  };
}
