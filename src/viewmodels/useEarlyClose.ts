import { useCallback, useMemo } from 'react';

import { hm, todayIso } from '../core/format';
import { confirm } from '../core/dialog';
import { toast } from '../core/toast';
import { ApiError } from '../core/api/client';
import * as panel from '../services/panelService';
import { useAction } from './useAction';
import { useResource } from './useResource';
import { useSession } from '../context/SessionContext';
import type { Appointment, StaffProfile } from '../models/types';

/** Sunucunun çakışma saydığı durumlar (AppointmentStatus.BLOCKING ile aynı). */
const CAKISAN = ['CONFIRMED', 'COMPLETED', 'NO_SHOW'];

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

  // Mesai bloğu her zaman giriş yapan berberin takvimine açılır (staffId null → kendi kaydı);
  // bu yüzden listede de o berberin randevularına bakılır.
  const benimId = session?.staffId ?? null;
  const apptsResource = useResource<Appointment[]>(
    () => panel.getAppointments(bugun, bugun, benimId),
    [bugun, benimId],
    'appointments',
  );

  /** Şimdi ile kapanış arasında kalan ve sunucunun da çakışma sayacağı randevular. */
  const randevular = useMemo(() => {
    const de = (a: Appointment) => a.startTime.slice(11, 16);
    return (apptsResource.data ?? [])
      .filter((a) => a.startTime.slice(0, 10) === bugun && CAKISAN.includes(a.status) && de(a) >= simdi && de(a) < bitis)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [apptsResource.data, bugun, simdi, bitis]);

  const gorunur = profile != null && simdi < bitis;

  const bitir = useCallback(async () => {
    if (!gorunur) return;

    const startTime = `${bugun}T${simdi}:00`;
    const endTime = `${bugun}T${bitis}:00`;
    const reason = 'Erken mesai bitişi';

    const doCreate = async (force = false) => {
      return panel.createBlock({ staffId, startTime, endTime, reason, force });
    };

    // Aralıkta randevu varsa pencere önce onları saysın: berber neyi kapatacağını görsün.
    // Sunucu force ile yalnız saati kapatır; randevuların durumu değişmez, iptal edilmez.
    const n = randevular.length;
    if (n > 0) {
      const liste = randevular.map((a) => `${hm(a.startTime)} ${a.customerName}`).join('\n');
      const onay = await confirm(
        'Bu aralıkta randevu var',
        `Bugün ${hm(simdi)}–${hm(bitis)} arası kapanacak. Bu aralıkta ${n} randevu var:\n${liste}\n\nRandevular iptal edilmez, olduğu gibi kalır; yalnız bu saatlere yeni randevu alınamaz.`,
        'Yine de bitir',
        true,
      );
      if (!onay) return;
    } else if (!(await confirm('Mesai bitirilsin mi?', `Bugün ${simdi}–${bitis} arası randevuya kapanır.`, 'Bitir'))) {
      return;
    }

    // run hatayi kendisi yakalar ve undefined doner; cakisma (400 'randevu var') onu ayirmak icin ilk deneme dogrudan.
    try {
      await doCreate(n > 0);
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
  }, [gorunur, simdi, bitis, bugun, staffId, run, onDone, randevular]);

  return {
    gorunur,
    simdi,
    bitis,
    /** Şimdi ile kapanış arasındaki randevular (onay penceresinde listelenir). */
    randevular,
    busy,
    bitir,
  };
}

