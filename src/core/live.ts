import { Platform } from 'react-native';

import { API_BASE_URL } from './config';

/**
 * Uygulama açıkken backend'le açık duran anlık bağlantı (WebSocket: /api/panel/ws).
 * Yeni istek, iptal, onay gibi olaylar saniyesinde gelir; liste yenilemeyi beklemeye gerek kalmaz.
 * Bağlantı koparsa kendiliğinden yeniden bağlanır (1 sn, 2 sn, 4 sn ... en fazla 30 sn arayla).
 *
 * Uygulama kapalıyken bu bağlantı yoktur; o durumda telefon bildirimi (push) devreye girer.
 */

export interface LiveEvent {
  type: 'HELLO' | 'REQUEST' | 'CANCELED' | 'CHANGED' | string;
  /** Doluysa kullanıcıya bildirim gösterilir; boşsa sadece listeler tazelenir. */
  title?: string;
  body?: string;
  appointmentId?: number;
  date?: string;
}

export interface LiveHandlers {
  onEvent: (e: LiveEvent) => void;
  onStatus?: (connected: boolean) => void;
}

/** React Native'in WebSocket'i üçüncü parametrede başlık alır (tarayıcınınki almaz, TS tipi tarayıcıdan geliyor). */
type NativeWebSocketCtor = new (
  url: string,
  protocols: string | string[] | null,
  options: { headers: Record<string, string> },
) => WebSocket;

let connectedNow = false;

/** Anlık bağlantı şu an açık mı (açıksa telefon bildirimini ikinci kez göstermeye gerek yok). */
export function isLiveConnected(): boolean {
  return connectedNow;
}

export function liveUrl(base: string = API_BASE_URL): string {
  return base.replace(/^http/, 'ws') + '/api/panel/ws';
}

/** Bağlantıyı açar; dönen fonksiyon bağlantıyı kapatır ve yeniden bağlanmayı durdurur. */
export function openLive(token: string, handlers: LiveHandlers): () => void {
  // Tarayıcı WebSocket'i başlık (Authorization) gönderemez; web önizlemede düzenli yenileme yeterli.
  if (Platform.OS === 'web') return () => undefined;

  let socket: WebSocket | null = null;
  let stopped = false;
  let attempt = 0;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  const setStatus = (c: boolean) => {
    if (connectedNow === c) return;
    connectedNow = c;
    handlers.onStatus?.(c);
  };

  const scheduleRetry = () => {
    if (stopped || retryTimer) return;
    const delay = Math.min(30_000, 1000 * 2 ** attempt);
    attempt += 1;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, delay);
  };

  const connect = () => {
    if (stopped) return;
    const Native = WebSocket as unknown as NativeWebSocketCtor;
    const ws = new Native(liveUrl(), null, { headers: { Authorization: `Bearer ${token}` } });
    socket = ws;
    ws.onmessage = (m) => {
      let e: LiveEvent;
      try {
        e = JSON.parse(String(m.data)) as LiveEvent;
      } catch {
        return;
      }
      if (e.type === 'HELLO') {
        attempt = 0;
        setStatus(true);
      }
      handlers.onEvent(e);
    };
    ws.onerror = () => {
      // ardından onclose gelir
    };
    ws.onclose = () => {
      if (socket === ws) socket = null;
      setStatus(false);
      scheduleRetry();
    };
  };

  connect();

  return () => {
    stopped = true;
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
    const s = socket;
    socket = null;
    s?.close();
    setStatus(false);
  };
}
