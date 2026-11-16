import { useState } from 'react';

import { useSession } from '../context/SessionContext';
import { confirm } from '../core/dialog';
import { toast } from '../core/toast';
import { deleteAccount } from '../services/panelService';

export const CONFIRM_WORD = 'SİL';

/** Hesap silme: şifre (+ sahip için onay kelimesi), son bir "emin misin" sorusu, silme ve oturumu kapatma. */
export function useDeleteAccount() {
  const { session, isOwner, signOut } = useSession();
  const [password, setPassword] = useState('');
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const ready = password.length > 0 && (!isOwner || word.trim().toLocaleUpperCase('tr-TR') === CONFIRM_WORD);

  const remove = async () => {
    const ok = await confirm(
      'Emin misin?',
      isOwner ? `${session?.businessName ?? 'İşletmen'} ve bütün verileri kalıcı olarak silinecek. Bu işlem geri alınamaz.` : 'Hesabın kalıcı olarak silinecek. Bu işlem geri alınamaz.',
      'Kalıcı olarak sil',
      true,
    );
    if (!ok) return;
    setBusy(true);
    setError(undefined);
    try {
      await deleteAccount(password);
      await signOut();
      toast(isOwner ? 'İşletmen ve hesabın silindi' : 'Hesabın silindi');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Hesap silinemedi');
      setBusy(false);
    }
  };

  return { isOwner, password, setPassword, word, setWord, busy, error, ready, remove };
}
