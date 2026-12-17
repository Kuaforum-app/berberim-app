import { useEffect, useState } from 'react';

import { useSession } from '../context/SessionContext';
import { confirm } from '../core/dialog';
import { toast } from '../core/toast';
import { appleAvailable, appleSignIn, googleAvailable, googleSignIn, SocialCancelled } from '../core/socialAuth';
import { deleteAccount, getDeletionPreview } from '../services/panelService';

export const CONFIRM_WORD = 'SİL';

/** Hesap silme: şifre (+ sahip için onay kelimesi), son bir "emin misin" sorusu, silme ve oturumu kapatma. */
export function useDeleteAccount() {
  const { session, isOwner, signOut } = useSession();
  const [password, setPassword] = useState('');
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [apple, setApple] = useState(false);
  const [upcoming, setUpcoming] = useState(0);
  const google = googleAvailable();

  useEffect(() => {
    appleAvailable().then(setApple).catch(() => setApple(false));
    // Uyarı için; alınamazsa ekran yine çalışır (sunucu silmeyi engellemez)
    getDeletionPreview().then((p) => setUpcoming(p.upcomingAppointments)).catch(() => setUpcoming(0));
  }, []);

  const wordOk = !isOwner || word.trim().toLocaleUpperCase('tr-TR') === CONFIRM_WORD;
  const ready = password.length > 0 && wordOk;

  const sure = () =>
    confirm(
      'Emin misin?',
      (isOwner ? `${session?.businessName ?? 'İşletmen'} ve bütün verileri kalıcı olarak silinecek.` : 'Hesabın kalıcı olarak silinecek.')
        + (isOwner && upcoming > 0 ? ` İleri tarihli ${upcoming} randevu da silinecek; müşterilere haber gitmez.` : '')
        + ' Bu işlem geri alınamaz.',
      'Kalıcı olarak sil',
      true,
    );

  const send = async (auth: Parameters<typeof deleteAccount>[0]) => {
    setBusy(true);
    setError(undefined);
    try {
      await deleteAccount(auth);
      await signOut();
      toast(isOwner ? 'İşletmen ve hesabın silindi' : 'Hesabın silindi');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Hesap silinemedi');
      setBusy(false);
    }
  };

  const remove = async () => {
    if (await sure()) await send({ password });
  };

  /** Şifre yerine Google/Apple ile onay: önce "emin misin", sonra sağlayıcıdan o an jeton alınır (hesaba bağlı olmalı). */
  const removeWith = async (provider: 'GOOGLE' | 'APPLE') => {
    if (!(await sure())) return;
    setError(undefined);
    let idToken: string;
    try {
      idToken = (provider === 'GOOGLE' ? await googleSignIn() : await appleSignIn()).idToken;
    } catch (e) {
      if (!(e instanceof SocialCancelled)) setError(e instanceof Error ? e.message : 'Onay alınamadı');
      return;
    }
    await send({ provider, idToken });
  };

  return { isOwner, upcoming, password, setPassword, word, setWord, busy, error, ready, wordOk, remove, removeWith, google, apple };
}
