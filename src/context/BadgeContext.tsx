import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { openLive, type LiveEvent } from '../core/live';
import { showLocalNotification } from '../core/push';
import { useSession } from './SessionContext';

/** Alt menüdeki "İstekler" rozetinin (bekleyen istek sayısı) paylaşılan değeri. */
interface BadgeValue {
  pending: number;
  setPending: (n: number) => void;
  /** Sayfaları yenilemek için artan sayaç: onay/ret/ekleme sonrası tüm ekranlar tazelenir. */
  version: number;
  bump: () => void;
  /** Anlık bağlantı açık mı (değişiklikler saniyesinde geliyor). */
  live: boolean;
}

const Ctx = createContext<BadgeValue | null>(null);

/**
 * Anlık bağlantı kurulamazsa (ör. web önizleme, ağ sorunu) yedek olarak bu aralıkla tazelenir.
 * Bağlantı açıkken düzenli yenileme yapılmaz; değişiklik olunca backend haber verir.
 */
const POLL_MS = 30_000;

export function BadgeProvider({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  const [pending, setPending] = useState(0);
  const [version, setVersion] = useState(0);
  const [live, setLive] = useState(false);
  const liveRef = useRef(false);
  const bump = useCallback(() => setVersion((v) => v + 1), []);

  // Oturum açıkken ve uygulama ön plandayken: anlık bağlantı + (bağlantı yoksa) düzenli tazeleme.
  // Arka plana geçince bağlantı kapanır (pil); geri gelince hemen tazelenir ve yeniden bağlanır.
  useEffect(() => {
    if (!session) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    let closeLive: (() => void) | null = null;

    const onEvent = (e: LiveEvent) => {
      bump();
      if (e.title) {
        void showLocalNotification(e.title, e.body, {
          type: e.type,
          appointmentId: e.appointmentId != null ? String(e.appointmentId) : undefined,
          date: e.date,
        });
      }
    };
    const onStatus = (c: boolean) => {
      liveRef.current = c;
      setLive(c);
    };

    const start = () => {
      if (!timer) {
        timer = setInterval(() => {
          if (!liveRef.current) bump();
        }, POLL_MS);
      }
      if (!closeLive) closeLive = openLive(session.token, { onEvent, onStatus });
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
      closeLive?.();
      closeLive = null;
    };
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        bump();
        start();
      } else if (state === 'background') {
        stop();
      }
    });
    return () => {
      stop();
      sub.remove();
    };
  }, [session, bump]);

  const value = useMemo(() => ({ pending, setPending, version, bump, live }), [pending, version, bump, live]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBadge(): BadgeValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBadge, BadgeProvider içinde kullanılmalı.');
  return v;
}
