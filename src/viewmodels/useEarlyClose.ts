import { useCallback, useMemo } from 'react';

import { todayIso } from '../core/format';
import { confirm } from '../core/dialog';
import { toast } from '../core/toast';
import { ApiError } from '../core/api/client';
import * as panel from '../services/panelService';
import { useAction } from './useAction';
import { useResource } from './useResource';
import { useSession } from '../context/SessionContext';
import type { StaffProfile } from '../models/types';

export function useEarlyClose(onDone?: () => void) {
  const { session, isOwner } = useSession();
  const { busy, run } = useAction();

  const profileResource = useResource<StaffProfile>(
    () => panel.getMyProfile(),
    [],
    'profile',
  );

  const profile = profileResource.data;

  const bitis = useMemo(() => {
    if (!profile) return '21:00';
    const end = profile.workEndTime ?? profile.business?.workEndTime;
    if (end) return end.slice(0, 5);
    return '21:00';
  }, [profile]);

  const now = new Date();
  const simdi = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const bugun = todayIso();

  const staffId = isOwner ? null : (session?.staffId ?? null);

  const gorunur = profile != null && simdi < bitis;

  const bitir = useCallback(async () => {
    if (!gorunur) return;

    const confirmed = await confirm(
      'Mesai bitirilsin mi?',
      `Bugün ${simdi}–${bitis} arası randevuya kapanır.`,
      'Bitir',
    );

    if (!confirmed) return;

    const startTime = `${bugun}T${simdi}:00`;
    const endTime = `${bugun}T${bitis}:00`;
    const reason = 'Erken mesai bitişi';

    const doCreate = async (force = false) => {
      return panel.createBlock({ staffId, startTime, endTime, reason, force });
    };

    // run hatayi kendisi yakalar ve undefined doner; cakisma (400 'randevu var') onu ayirmak icin ilk deneme dogrudan.
    try {
      await doCreate();
    } catch (e) {
      const clash = e instanceof ApiError && e.status === 400 && /randevu var/i.test(e.message);
      if (!clash) {
        await run(() => Promise.reject(e), 'Mesai bitirilemedi');
        return;
      }
      if (!(await confirm('Bu aralıkta randevu var', e.message, 'Yine de bitir', true))) return;
      const ok = await run(() => doCreate(true).then(() => true), 'Mesai bitirilemedi');
      if (!ok) return;
    }

    toast('Mesai bitirildi, bugün yeni randevu alınmaz');
    onDone?.();
  }, [gorunur, simdi, bitis, bugun, staffId, run, onDone]);

  return {
    gorunur,
    simdi,
    bitis,
    busy,
    bitir,
  };
}

