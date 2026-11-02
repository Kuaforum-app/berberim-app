import { useState } from 'react';

import { errorMessage } from '../core/error';
import * as auth from '../services/authService';
import { checkPassword } from '../core/password';

type Step = 'email' | 'code' | 'done';

/** Şifremi unuttum: e-posta → 6 haneli kod + yeni şifre → bitti. */
export function useForgotPassword(initialEmail = '') {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    setError(null);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const sendCode = () =>
    run(async () => {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Geçerli bir e-posta girin.');
      await auth.forgotPassword(email);
      setInfo(`Bu adres kayıtlıysa ${email.trim()} adresine 6 haneli bir kod gönderdik. Gelmediyse istenmeyen klasörüne bakın.`);
      setStep('code');
    });

  const resend = () =>
    run(async () => {
      await auth.forgotPassword(email);
      setInfo('Yeni kod istendi. Bir dakikadan kısa sürede tekrar istenirse yeni kod gönderilmez.');
    });

  const reset = () =>
    run(async () => {
      if (!/^\d{6}$/.test(code.trim())) throw new Error('E-postadaki 6 haneli kodu girin.');
      const pw = checkPassword(password);
      if (!pw.ok) throw new Error(pw.problem ?? 'Şifre yeterince güvenli değil.');
      await auth.resetPassword(email, code, password);
      setStep('done');
    });

  return {
    step,
    email,
    setEmail,
    code,
    setCode: (v: string) => setCode(v.replace(/\D/g, '').slice(0, 6)),
    password,
    setPassword,
    error,
    info,
    busy,
    sendCode,
    resend,
    reset,
    back: () => {
      setStep('email');
      setError(null);
    },
  };
}
