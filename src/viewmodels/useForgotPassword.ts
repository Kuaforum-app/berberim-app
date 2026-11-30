import { useState, useEffect } from 'react';

import { errorMessage } from '../core/error';
import * as auth from '../services/authService';
import { checkPassword } from '../core/password';
import { ApiError } from '../core/api/client';

type Step = 'email' | 'code' | 'password' | 'done';

const RESEND_WAIT_SECONDS = 180;

/** Şifremi unuttum: e-posta → 6 haneli kod (sunucuda doğrulanır) → yeni şifre → bitti. */
export function useForgotPassword(initialEmail = '') {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordAgain, setPasswordAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendLeft, setResendLeft] = useState(0);

  useEffect(() => {
    if (resendLeft > 0) {
      const timer = setTimeout(() => {
        setResendLeft((v) => v - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendLeft]);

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
      setResendLeft(RESEND_WAIT_SECONDS);
    });

  const resend = () =>
    run(async () => {
      if (resendLeft > 0) return;
      await auth.forgotPassword(email);
      setInfo('Yeni kod gönderildi. Gelmediyse istenmeyen klasörüne bak.');
      setResendLeft(RESEND_WAIT_SECONDS);
    });

  const verifyCode = () =>
    run(async () => {
      if (!/^\d{6}$/.test(code.trim())) throw new Error('E-postadaki 6 haneli kodu girin.');
      await auth.verifyResetCode(email, code);
      setInfo(null);
      setStep('password');
    });

  const reset = async () => {
    setError(null);
    setBusy(true);
    try {
      const pw = checkPassword(password);
      if (!pw.ok) throw new Error(pw.problem ?? 'Şifre yeterince güvenli değil.');
      if (password !== passwordAgain) throw new Error('Şifreler aynı değil.');
      await auth.resetPassword(email, code, password);
      setStep('done');
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) {
        setCode('');
        setStep('code');
        setError('Kodun süresi dolmuş olabilir. Yeni kod iste ya da kodu tekrar gir.');
      } else {
        setError(errorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  };

  return {
    step,
    email,
    setEmail,
    code,
    setCode: (v: string) => setCode(v.replace(/\D/g, '').slice(0, 6)),
    password,
    setPassword,
    passwordAgain,
    setPasswordAgain,
    error,
    info,
    busy,
    resendLeft,
    sendCode,
    resend,
    verifyCode,
    reset,
    back: () => {
      setStep('email');
      setError(null);
      setResendLeft(0);
    },
    backToCode: () => {
      setStep('code');
      setPassword('');
      setPasswordAgain('');
      setError(null);
    },
  };
}
