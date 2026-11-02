/**
 * Kısa, kendiliğinden kaybolan bilgi mesajı (ör. "Kaydedildi"). Kapatmak için dokunmak gerekmez;
 * ekran değişse de görünür kalır. Gösterimi components/Toast.tsx yapar.
 */
export interface ToastMessage {
  id: number;
  text: string;
  icon?: 'checkmark-circle' | 'information-circle';
}

type Listener = (t: ToastMessage) => void;
const listeners = new Set<Listener>();
let seq = 0;

export function toast(text: string, icon: ToastMessage['icon'] = 'checkmark-circle'): void {
  const t = { id: ++seq, text, icon };
  listeners.forEach((l) => l(t));
}

export function onToast(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
