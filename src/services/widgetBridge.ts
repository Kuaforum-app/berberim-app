import { NativeModules, Platform } from 'react-native';

import type { WidgetSnapshot } from '../core/widget';

interface NativeWidgetModule {
  setTodaySnapshot?: (json: string) => void;
  clear?: () => void;
}

const nativeWidget: NativeWidgetModule | undefined =
  Platform.OS === 'android' ? NativeModules.HadiBakimaWidget : undefined;

/** Bugünün özetini Android ana ekran widget'ına yazar ve widget'ı hemen yeniler. */
export function syncWidgetSnapshot(snapshot: WidgetSnapshot): void {
  if (!nativeWidget?.setTodaySnapshot) return;
  try {
    nativeWidget.setTodaySnapshot(JSON.stringify(snapshot));
  } catch {
    // Widget modülü olmayan eski geliştirme derlemelerinde sessizce atla
  }
}

/** Oturum kapatılınca widget'taki işletme randevu verisini temizler. */
export function clearWidgetSnapshot(): void {
  if (!nativeWidget?.clear) return;
  try {
    nativeWidget.clear();
  } catch {
    // sessiz
  }
}
