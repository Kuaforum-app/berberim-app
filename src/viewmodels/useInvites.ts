import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Share } from 'react-native';

import { useSession } from '../context/SessionContext';
import { confirm } from '../core/dialog';
import { toast } from '../core/toast';
import type { Invite } from '../models/types';
import * as owner from '../services/ownerService';
import { useAction } from './useAction';
import { useResource } from './useResource';

/** Sahip: çalışan davet kodu oluşturur, paylaşır, iptal eder. */
export function useInvites() {
  const { session } = useSession();
  const { busy, run } = useAction();
  const res = useResource(() => owner.getInvites(), [], 'staff');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [created, setCreated] = useState<Invite | null>(null);

  const message = (i: Invite) =>
    `${session?.businessName ?? 'İşletmemiz'} seni HadiBakıma’da ekibine davet ediyor.\n\n` +
    `1) HadiBakıma uygulamasını aç\n2) “Davet koduyla katıl”a dokun\n3) Kodu gir: ${i.displayCode}\n\n` +
    `ya da bu linke dokun: ${i.link}\n\nKod 7 gün geçerli ve tek kullanımlık.`;

  async function create() {
    const i = await run(() => owner.createInvite(name.trim() || null), 'Davet oluşturulamadı');
    if (i) {
      setCreated(i);
      await res.reload();
    }
  }

  const share = (i: Invite) => Share.share({ message: message(i) }).catch(() => undefined);

  async function copy(i: Invite) {
    await Clipboard.setStringAsync(message(i));
    toast('Davet mesajı kopyalandı');
  }

  async function cancel(i: Invite) {
    if (!(await confirm('Davet iptal edilsin mi?', `${i.displayCode} kodu artık çalışmaz.`, 'İptal et', true))) return;
    const ok = await run(async () => {
      await owner.cancelInvite(i.id);
      return true;
    }, 'İptal edilemedi');
    if (ok) {
      toast('Davet iptal edildi', 'information-circle');
      await res.reload();
    }
  }

  return {
    pending: res.data ?? [],
    reload: res.reload,
    busy,
    open,
    start: () => {
      setName('');
      setCreated(null);
      setOpen(true);
    },
    close: () => setOpen(false),
    name,
    setName,
    created,
    create,
    share,
    copy,
    cancel,
  };
}
