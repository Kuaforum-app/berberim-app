import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { setAuthToken, setRefreshToken, setTokensRefreshedHandler, setUnauthorizedHandler, syncSession } from '../core/api/client';
import { forgetAccount, listAccounts, rememberAccount, updateAccountTokens } from '../core/storage/accountStorage';
import { clearSession, readSession, saveSession } from '../core/storage/sessionStorage';
import { forgetRecentProfile, listRecentProfiles, type RecentProfile, saveRecentProfile } from '../core/storage/accountStorage';
import type { AuthResponse, JoinPayload, RegisterBusinessPayload, Session } from '../models/types';
import * as authService from '../services/authService';
import { unregisterDevice } from '../services/deviceService';
import { clearWidgetSnapshot } from '../services/widgetBridge';
import { forgetPushToken, lastPushToken } from '../core/push';
import { resetPlanCache } from '../viewmodels/usePlan';

interface SessionValue {
  /** Açılışta kayıtlı oturum okunurken true. */
  loading: boolean;
  session: Session | null;
  isOwner: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterBusinessPayload) => Promise<void>;
  /** Sunucunun verdiği oturumla giriş yapar (Google / Apple girişi). */
  signInWith: (res: AuthResponse, provider?: 'GOOGLE' | 'APPLE') => Promise<void>;
  /** Davet koduyla çalışan olarak katılır (hesap açılır ve giriş yapılır). */
  join: (payload: JoinPayload) => Promise<void>;
  /** Bu hesaptan çıkar ve hesabı telefondaki listeden siler. */
  signOut: () => Promise<void>;
  /** Bu telefonda daha önce giriş yapılmış hesaplar (en son kullanılan önce). */
  accounts: Session[];
  /** Kayıtlı başka bir hesaba şifresiz geçer. */
  switchAccount: (staffId: number) => Promise<void>;
  /** Mevcut hesabı listede tutup giriş ekranına döner (başka hesapla giriş için). */
  addAccount: () => Promise<void>;
  /** Abonelik bilgisi gibi alanları günceller. */
  patchSession: (patch: Partial<Session>) => void;
  /** Son giriş yapan profiller (çıkış yapınca kalır). */
  recentProfiles: RecentProfile[];
  /** Son giriş listesinden bir profili siler. */
  forgetRecentProfile: (staffId: number) => Promise<void>;
}

const Ctx = createContext<SessionValue | null>(null);

function toSession(r: AuthResponse): Session {
  if ((r.role !== 'OWNER' && r.role !== 'STAFF') || r.staffId == null || r.businessId == null) {
    throw new Error('Bu uygulama yalnızca işletme hesapları içindir. Yönetici hesabı web panelinden kullanılır.');
  }
  return {
    token: r.accessToken,
    refreshToken: r.refreshToken,
    role: r.role,
    staffId: r.staffId,
    businessId: r.businessId,
    fullName: r.fullName,
    businessName: r.businessName ?? '',
    businessSlug: r.businessSlug ?? '',
    subscriptionEndsAt: r.subscriptionEndsAt,
    subscriptionActive: r.subscriptionActive,
    trial: r.trial,
    autoRenew: r.autoRenew ?? false,
    emailVerified: r.emailVerified,
    businessPublished: r.businessPublished ?? true,
    setupCompleted: r.setupCompleted ?? null,
    profileHintDismissed: r.profileHintDismissed ?? null,
  };
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [accounts, setAccounts] = useState<Session[]>([]);
  const [recentProfiles, setRecentProfiles] = useState<RecentProfile[]>([]);
  const current = useRef<Session | null>(null);

  const refreshAccounts = useCallback(async () => setAccounts(await listAccounts()), []);

  const apply = useCallback(
    async (s: Session | null) => {
      if (current.current?.staffId !== s?.staffId) resetPlanCache();
      current.current = s;
      setAuthToken(s?.token ?? null);
      setRefreshToken(s?.refreshToken ?? null);
      setSession(s);
      if (s) {
        await saveSession(JSON.stringify(s));
        await rememberAccount(s);
      } else {
        clearWidgetSnapshot();
        await clearSession();
      }
      await refreshAccounts();
    },
    [refreshAccounts],
  );

  /** Telefon bu hesabın bildirimlerini almasın (ağ yoksa sessizce geç). */
  const dropPush = useCallback(async () => {
    const push = lastPushToken();
    if (!push) return;
    try {
      await unregisterDevice(push);
    } catch {
      /* yoksay */
    }
    forgetPushToken();
  }, []);

  useEffect(() => {
    void refreshAccounts();
    void listRecentProfiles().then(setRecentProfiles);
    setUnauthorizedHandler(() => {
      // Oturum süresi doldu / şifre değişti: bu hesap listeden de çıkar
      const s = current.current;
      void (async () => {
        if (s) await forgetAccount(s.staffId);
        await apply(null);
      })();
    });
    // Erişim jetonu kendiliğinden yenilendiğinde yeni jetonları cihaza yaz
    setTokensRefreshedHandler((accessToken, newRefresh, fresh, stale) => {
      if (stale) {
        if (fresh?.staffId != null && fresh.staffId !== current.current?.staffId) void updateAccountTokens(fresh.staffId, accessToken, newRefresh);
        return;
      }
      const s = current.current;
      if (!s) return;
      // Yenileme sürerken hesap değiştirildiyse eski hesabın cevabı yeni oturuma yazılmaz
      if (fresh && (fresh.staffId !== s.staffId || fresh.businessId !== s.businessId)) return;
      // Yenileme cevabı girişle aynıdır: abonelik, deneme, kurulum vb. sunucudan güncellenir
      const next: Session = fresh
        ? {
            ...s,
            ...toSession(fresh),
            token: accessToken,
            refreshToken: newRefresh ?? s.refreshToken,
            // Eski sunucu alanı göndermezse telefonda kapatılmış satır geri gelmesin
            profileHintDismissed: fresh.profileHintDismissed ?? s.profileHintDismissed,
          }
        : { ...s, token: accessToken, refreshToken: newRefresh ?? s.refreshToken };
      current.current = next;
      setSession(next);
      void saveSession(JSON.stringify(next)).then(() => rememberAccount(next));
    });
    (async () => {
      const raw = await readSession();
      if (raw) {
        try {
          const stored = JSON.parse(raw) as Session;
          if (stored?.token) {
            // Eski sürümden kalan oturumda bu alanlar yok: doğrulanmış say (sunucu yine de denetler)
            const s: Session = { 
              ...stored, 
              emailVerified: stored.emailVerified ?? true, 
              businessPublished: stored.businessPublished ?? true, 
              refreshToken: stored.refreshToken ?? '',
              setupCompleted: stored.setupCompleted ?? null,
              profileHintDismissed: stored.profileHintDismissed ?? null,
            };
            current.current = s;
            setAuthToken(s.token);
            setRefreshToken(s.refreshToken);
            setSession(s);
            await rememberAccount(s);
            await refreshAccounts();
            void syncSession();
          }
        } catch {
          await clearSession();
        }
      }
      setLoading(false);
    })();
    return () => {
      setUnauthorizedHandler(null);
      setTokensRefreshedHandler(null);
    };
  }, [apply, refreshAccounts]);

  // Uygulama öne gelince oturumu sunucuyla eşitle (en fazla 5 dakikada bir)
  const lastSync = useRef(0);
  useEffect(() => {
    const last = lastSync;
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active' || !current.current) return;
      const now = Date.now();
      if (now - last.current < 5 * 60 * 1000) return;
      last.current = now;
      void syncSession();
    });
    return () => sub.remove();
  }, []);

  const remember = useCallback(
    async (s: Session, email: string | null, provider: RecentProfile['provider']) => {
      await saveRecentProfile({ staffId: s.staffId, fullName: s.fullName, businessName: s.businessName, role: s.role, email, provider });
      setRecentProfiles(await listRecentProfiles());
    },
    [],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const s = toSession(await authService.login(email, password));
      await apply(s);
      await remember(s, email.trim(), 'PASSWORD');
    },
    [apply, remember],
  );

  const register = useCallback(
    async (payload: RegisterBusinessPayload) => {
      const s = toSession(await authService.registerBusiness(payload));
      await apply(s);
      await remember(s, payload.email.trim(), 'PASSWORD');
    },
    [apply, remember],
  );

  const signInWith = useCallback(
    async (res: AuthResponse, provider?: 'GOOGLE' | 'APPLE') => {
      const s = toSession(res);
      await apply(s);
      if (provider) await remember(s, null, provider);
    },
    [apply, remember],
  );

  const join = useCallback(
    async (payload: JoinPayload) => {
      const s = toSession(await authService.joinWithInvite(payload));
      await apply(s);
      await remember(s, payload.email.trim(), 'PASSWORD');
    },
    [apply, remember],
  );

  const signOut = useCallback(async () => {
    await dropPush();
    // Sunucu bu cihazın jeton zincirini kapatsın; ağ hatası olsa da yerelde çıkış yapılır.
    const rt = current.current?.refreshToken;
    if (rt) await authService.logout(rt).catch(() => undefined);
    if (current.current) await forgetAccount(current.current.staffId);
    await apply(null);
  }, [apply, dropPush]);

  const switchAccount = useCallback(
    async (staffId: number) => {
      if (current.current?.staffId === staffId) return;
      const target = (await listAccounts()).find((a) => a.staffId === staffId);
      if (!target) return;
      // Bildirimler yeni hesaba geçsin: cihaz kaydı oturum değişince yeniden yapılır
      await dropPush();
      await apply(target);
    },
    [apply, dropPush],
  );

  const addAccount = useCallback(async () => {
    await dropPush();
    await apply(null);
  }, [apply, dropPush]);

  const patchSession = useCallback((patch: Partial<Session>) => {
    setSession((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      void saveSession(JSON.stringify(next));
      void rememberAccount(next).then(refreshAccounts);
      current.current = next;
      return next;
    });
  }, [refreshAccounts]);

  const handleForgetRecentProfile = useCallback(async (staffId: number) => {
    await forgetRecentProfile(staffId);
    setRecentProfiles(await listRecentProfiles());
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      loading,
      session,
      isOwner: session?.role === 'OWNER',
      signIn,
      register,
      signInWith,
      join,
      signOut,
      accounts,
      switchAccount,
      addAccount,
      patchSession,
      recentProfiles,
      forgetRecentProfile: handleForgetRecentProfile,
    }),
    [
      loading,
      session,
      signIn,
      register,
      signInWith,
      join,
      signOut,
      accounts,
      switchAccount,
      addAccount,
      patchSession,
      recentProfiles,
      handleForgetRecentProfile,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession, SessionProvider içinde kullanılmalı.');
  return v;
}
