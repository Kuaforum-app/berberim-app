import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { SHOW_PLANS } from '../core/config';
import { showsLiveNotice } from '../core/plan';
import { openLive, type LiveEvent } from '../core/live';
import { showLocalNotification } from '../core/push';
import { useSession } from './SessionContext';

/** Hangi veri kümesi değiştiğini belirtir; yalnız ilgili ekranlar yenilenir. */
export type BadgeScope = 'appointments' | 'profile' | 'staff';

/** Alt menüdeki "İstekler" rozetinin (bekleyen istek sayısı) paylaşılan değeri. */
interface BadgeValue {
  pending: number;
  setPending: (n: number) => void;
  /** Scope'lu sayaçlar: her veri kümesi için ayrı versiyon. */
  versions: Record<BadgeScope, number>;
  /**
   * Belirli bir scope'u artırır. Scope verilmezse TÜM scope'lar artar (güvenli varsayılan:
   * hangi verinin değiştiği bilinmiyorsa her ekran tazelensin, kimse bayat veri göstermesin).
   */
  bump: (scope?: BadgeScope) => void;
  /** Tüm scope'ları artırır (genel değişiklik). */
  bumpAll: () => void;
  /** Belirli bir scope'un versiyonunu okur. */
  getVersion: (scope: BadgeScope) => number;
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
  const [versions, setVersions] = useState<Record<BadgeScope, number>>({
    appointments: 0,
    profile: 0,
    staff: 0,
  });
  const [live, setLive] = useState(false);
  const liveRef = useRef(false);

  const bump = useCallback((scope?: BadgeScope) => {
    setVersions((v) => {
      if (scope) return { ...v, [scope]: v[scope] + 1 };
      // Scope verilmedi: hangi veri değiştiği bilinmiyor → hepsini tazele
      return { appointments: v.appointments + 1, profile: v.profile + 1, staff: v.staff + 1 };
    });
  }, []);

  const bumpAll = useCallback(() => {
    setVersions((v) => ({
      appointments: v.appointments + 1,
      profile: v.profile + 1,
      staff: v.staff + 1,
    }));
  }, []);

  const getVersion = useCallback((scope: BadgeScope) => versions[scope], [versions]);

  // Oturum açıkken ve uygulama ön plandayken: anlık bağlantı + (bağlantı yoksa) düzenli tazeleme.
  // Arka plana geçince bağlantı kapanır (pil); geri gelince hemen tazelenir ve yeniden bağlanır.
  useEffect(() => {
    if (!session) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    let closeLive: (() => void) | null = null;

    const onEvent = (e: LiveEvent) => {
      // Canlı olayda tüm randevu ekranlarını yenile
      bump('appointments');
      if (e.title && showsLiveNotice(e.type, SHOW_PLANS)) {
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
          if (!liveRef.current) bump('appointments');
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
        bump('appointments');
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

  const value = useMemo(
    () => ({ pending, setPending, versions, bump, bumpAll, getVersion, live }),
    [pending, versions, bump, bumpAll, getVersion, live],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBadge(): BadgeValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBadge, BadgeProvider içinde kullanılmalı.');
  return v;
}
