import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { SHOW_PLANS } from './config';
import { showsLiveNotice } from './plan';
import { isLiveConnected } from './live';

/**
 * Telefon bildirimleri (platform katmanı).
 * Backend, Expo push servisi üzerinden bu cihazın "ExponentPushToken[...]" adresine bildirim gönderir.
 *
 * Not: Expo Go (Android) uzaktan bildirim desteklemez; bildirimleri denemek için "development build"
 * gerekir (README > Bildirimler). Bu durumda uygulama çalışmaya devam eder, sadece bildirim kaydı atlanır.
 */

let currentToken: string | null = null;

export function lastPushToken(): string | null {
  return currentToken;
}

export function forgetPushToken(): void {
  currentToken = null;
}

/** Uygulama açıkken gelen bildirim de üstte görünsün ve ses çıkarsın. */
export function configureForegroundDisplay(): void {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      // Uygulama açık ve anlık bağlantı varsa aynı olayı anlık bağlantı zaten gösterdi; push'u ikinci kez gösterme.
      const remote = (n.request.trigger as { type?: string } | null)?.type === 'push';
      const show = !(remote && isLiveConnected() && showsLiveNotice(n.request.content.data?.type as string | undefined, SHOW_PLANS));
      return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: true };
    },
  });
}

const CHANNEL_ID = 'requests';

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Randevu istekleri',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#3B2A24',
  });
}

let localReady: Promise<boolean> | null = null;

/** Uygulama içi (yerel) bildirim için izin ve kanal. Expo Go'da da çalışır. */
export function ensureLocalNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(false);
  if (!localReady) {
    localReady = (async () => {
      try {
        await ensureChannel();
        const existing = await Notifications.getPermissionsAsync();
        if (existing.granted) return true;
        if (!existing.canAskAgain) return false;
        return (await Notifications.requestPermissionsAsync()).granted;
      } catch {
        return false;
      }
    })();
    // reddedildiyse bir sonraki açılışta tekrar sorulabilsin
    void localReady.then((ok) => {
      if (!ok) localReady = null;
    });
  }
  return localReady;
}

/** Anlık bağlantıdan gelen olayı telefonda bildirim olarak gösterir (uygulama açıkken). */
export async function showLocalNotification(title: string, body: string | undefined, data: PushData): Promise<void> {
  if (!(await ensureLocalNotifications())) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body: body ?? '', data: { ...data }, sound: true },
      trigger: Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null,
    });
  } catch {
    /* bildirim gösterilemese de liste zaten tazelendi */
  }
}

export type PushUnavailableReason = 'web' | 'expo-go' | 'simulator' | 'denied' | 'no-project' | 'error';

export type PushTokenResult = { token: string } | { token: null; reason: PushUnavailableReason; detail?: string };

function isExpoGo(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient && Constants.appOwnership === 'expo';
}

/** İzin ister, Android bildirim kanalını açar ve bu cihazın push adresini döner. */
export async function obtainPushToken(): Promise<PushTokenResult> {
  if (Platform.OS === 'web') return { token: null, reason: 'web' };
  if (isExpoGo() && Platform.OS === 'android') return { token: null, reason: 'expo-go' };
  if (!Device.isDevice) return { token: null, reason: 'simulator' };

  try {
    await ensureChannel();

    const existing = await Notifications.getPermissionsAsync();
    let granted = existing.granted;
    if (!granted && existing.canAskAgain) granted = (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) return { token: null, reason: 'denied' };

    const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return { token: null, reason: 'no-project' };

    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    currentToken = data;
    return { token: data };
  } catch (e) {
    return { token: null, reason: 'error', detail: e instanceof Error ? e.message : String(e) };
  }
}

/** Bildirime dokunulduğunda backend'in koyduğu veriler. */
export interface PushData {
  type?: 'REQUEST' | 'CANCELED' | 'REMINDER' | 'STAFF_JOINED' | string;
  appointmentId?: string;
  date?: string;
}

export function readPushData(response: Notifications.NotificationResponse | null | undefined): PushData | null {
  const data = response?.notification.request.content.data as PushData | undefined;
  return data && typeof data === 'object' ? data : null;
}
