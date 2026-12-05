import * as SecureStore from 'expo-secure-store';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ImageStyle, Platform, StyleSheet, TextStyle, useColorScheme, ViewStyle } from 'react-native';

import { darkColors, lightColors, makeShadow, makeTypography, type Palette, type Scheme, type Typography } from '../core/theme';

/**
 * Açık / koyu mod.
 * Tercih: 'system' (telefonun ayarı), 'light' ya da 'dark'. Cihazda saklanır, hesaptan bağımsızdır.
 *
 * Not: "telefona uy" seçeneği app.json'daki userInterfaceStyle "automatic" olan bir APK'da çalışır.
 * Eski APK telefonu hep açık mod bildirir; elle seçilen koyu mod ise her APK'da çalışır.
 */
export type ThemePreference = 'system' | Scheme;

interface ThemeValue {
  scheme: Scheme;
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  colors: Palette;
  typography: Typography;
  shadow: ReturnType<typeof makeShadow>;
}

const KEY = 'berberim_theme';

async function readPreference(): Promise<ThemePreference | null> {
  try {
    const v = Platform.OS === 'web' ? localStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY);
    // 'Telefona uy' kaldırıldı (5 Ara); eski 'system' kaydı açık temaya düşer.
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

async function writePreference(p: ThemePreference): Promise<void> {
  try {
    if (Platform.OS === 'web') localStorage.setItem(KEY, p);
    else await SecureStore.setItemAsync(KEY, p);
  } catch {
    /* saklanamazsa yalnız bu oturumda geçerli olur */
  }
}

const build = (scheme: Scheme, preference: ThemePreference, setPreference: (p: ThemePreference) => void): ThemeValue => {
  const c = scheme === 'dark' ? darkColors : lightColors;
  return { scheme, preference, setPreference, colors: c, typography: makeTypography(c), shadow: makeShadow(scheme) };
};

const fallback = build('light', 'light', () => {});
const Ctx = createContext<ThemeValue>(fallback);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  // Varsayılan açık tema (kullanıcı kararı 29 Kas); Menü > Görünüm'den değiştirilebilir
  const [preference, setPref] = useState<ThemePreference>('light');

  useEffect(() => {
    let alive = true;
    readPreference().then((p) => alive && p && setPref(p));
    return () => {
      alive = false;
    };
  }, []);

  const setPreference = useCallback((p: ThemePreference) => {
    setPref(p);
    writePreference(p);
  }, []);

  const scheme: Scheme = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const value = useMemo(() => build(scheme, preference, setPreference), [scheme, preference, setPreference]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

/**
 * Temaya bağlı stil dosyası. Kullanım:
 *   const useStyles = makeStyles((c) => ({ card: { backgroundColor: c.surface } }));
 *   function Ekran() { const s = useStyles(); ... }
 * Her mod için StyleSheet bir kez kurulur ve saklanır.
 */
type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

export function makeStyles<T extends NamedStyles>(factory: (c: Palette, t: { typography: Typography; shadow: ReturnType<typeof makeShadow>; scheme: Scheme }) => T) {
  const cache: Partial<Record<Scheme, T>> = {};
  return function useStyles(): T {
    const { colors, typography, shadow, scheme } = useTheme();
    let sheet = cache[scheme];
    if (!sheet) {
      sheet = StyleSheet.create(factory(colors, { typography, shadow, scheme }));
      cache[scheme] = sheet;
    }
    return sheet;
  };
}
