import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { configureForegroundDisplay, obtainPushToken, readPushData, type PushData } from '../core/push';
import { SHOW_PLANS } from '../core/config';
import { navigationRef } from '../navigation/navigationRef';
import { registerDevice } from '../services/deviceService';

configureForegroundDisplay();

// Soğuk açılıştaki "son dokunulan bildirim" yalnız bir kez işlenir. Eskiden oturum her tazelendiğinde
// (ör. randevu onayından sonra) tekrar okunuyor, eski bildirim kullanıcıyı Takvim'e atıyordu.
let coldStartHandled = false;

function openFromPush(data: PushData | null, tries = 0) {
  if (!data) return;
  // Soğuk açılışta gezinme henüz hazır olmayabilir: 10 sn'ye kadar 250 ms arayla bekle (eskiden yönlendirme kayboluyordu).
  if (!navigationRef.isReady()) {
    if (tries < 40) setTimeout(() => openFromPush(data, tries + 1), 250);
    return;
  }
  if (data.type === 'REQUEST') navigationRef.navigate('Tabs', { screen: 'Requests' });
  else if (data.type === 'STAFF_JOINED') navigationRef.navigate('Staff');
  else if (data.type === 'SUBSCRIPTION') {
    if (SHOW_PLANS) navigationRef.navigate('Plan');
  }
  // REMINDER / CANCELED: o günün takvimi; hatırlatmada randevu penceresi de açılır ("Hatırlat" tek dokunuş).
  else navigationRef.navigate('Tabs', { screen: 'Calendar', params: { date: data.date, appointmentId: data.type === 'REMINDER' ? Number(data.appointmentId) : undefined } });
}

/**
 * Oturum açıkken: bildirim iznini alır, cihazı backend'e kaydeder,
 * gelen bildirimde listeleri tazeler, bildirime dokununca ilgili ekranı açar.
 */
export function usePushNotifications() {
  const { session } = useSession();
  const { bump } = useBadge();
  const registeredFor = useRef<number | null>(null);
  const staffId = session?.staffId ?? null;

  // Cihaz kaydı (hesap değişirse yeniden)
  useEffect(() => {
    if (!session || registeredFor.current === session.staffId) return;
    let cancelled = false;
    (async () => {
      const result = await obtainPushToken();
      if (cancelled) return;
      if (!('reason' in result)) {
        try {
          await registerDevice(result.token);
          registeredFor.current = session.staffId;
        } catch {
          /* bir sonraki açılışta tekrar denenir */
        }
      } else if (__DEV__ && result.reason !== 'web') {
        console.log(`[bildirim] kayıt atlandı: ${result.reason}${result.detail ? ` (${result.detail})` : ''}`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session]);

  useEffect(() => {
    if (!session) registeredFor.current = null;
  }, [session]);

  // Dinleyiciler
  useEffect(() => {
    if (!staffId || Platform.OS === 'web') return;
    const received = Notifications.addNotificationReceivedListener(() => bump());
    const tapped = Notifications.addNotificationResponseReceivedListener((r) => {
      bump();
      openFromPush(readPushData(r));
    });
    // Uygulama kapalıyken bildirime dokunularak açıldıysa (uygulama ömründe bir kez)
    if (!coldStartHandled) {
      coldStartHandled = true;
      Notifications.getLastNotificationResponseAsync()
        .then((r) => {
          if (r) {
            openFromPush(readPushData(r));
            return Notifications.clearLastNotificationResponseAsync();
          }
        })
        .catch(() => undefined);
    }
    return () => {
      received.remove();
      tapped.remove();
    };
  }, [staffId, bump]);
}
