import { Alert, Platform } from 'react-native';

/**
 * Onay ve bilgi pencereleri. Telefonda uygulamanın kendi tasarımındaki pencere (components/DialogHost.tsx)
 * açılır; DialogHost bağlı değilse yerel uyarıya, webde tarayıcı penceresine düşer.
 */
export interface DialogRequest {
  title: string;
  message?: string;
  confirmLabel?: string;
  /** Yoksa yalnız "Tamam" düğmesi olan bilgi penceresidir. */
  cancelLabel?: string;
  destructive?: boolean;
  resolve: (ok: boolean) => void;
}

type Listener = (d: DialogRequest) => void;
let host: Listener | null = null;

export function setDialogHost(l: Listener | null): void {
  host = l;
}

/** Onay sorusu. */
export function confirm(title: string, message: string, confirmLabel = 'Evet', destructive = false): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' ? window.confirm(`${title}\n\n${message}`) : false);
  }
  return new Promise((resolve) => {
    if (host) {
      host({ title, message, confirmLabel, cancelLabel: 'Vazgeç', destructive, resolve });
      return;
    }
    Alert.alert(title, message, [
      { text: 'Vazgeç', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ]);
  });
}

/** Kısa bilgi/hata penceresi. */
export function notify(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  if (host) {
    host({ title, message, confirmLabel: 'Tamam', resolve: () => {} });
    return;
  }
  Alert.alert(title, message);
}
