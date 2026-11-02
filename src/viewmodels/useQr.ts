import { useBusinessLink } from './useBusinessLink';

/** QR ekranı için herkese açık link ve işletme adı. */
export function useQr() {
  return useBusinessLink();
}
