import { money } from './format.ts';

export type SessionPackageStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELED';

export const PACKAGE_SESSION_PRESETS = [4, 6, 8, 10, 12] as const;

export function packageStatusMeta(status: string | null | undefined): {
  label: string;
  tone: 'accent' | 'done' | 'danger';
} {
  switch (status) {
    case 'COMPLETED':
      return { label: 'Tamamlandı', tone: 'done' };
    case 'CANCELED':
      return { label: 'İptal', tone: 'danger' };
    default:
      return { label: 'Aktif', tone: 'accent' };
  }
}

export function sessionProgressPercent(completed: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  const pct = Math.round((Math.max(0, completed) / total) * 100);
  return Math.max(0, Math.min(100, pct));
}

export function sessionRatioText(completed: number, total: number): string {
  return `${Math.max(0, completed)} / ${Math.max(0, total)} seans`;
}

export function paymentSummaryText(
  totalPrice: number | null | undefined,
  paidAmount: number | null | undefined,
  remainingAmount: number | null | undefined,
): string | null {
  if (totalPrice == null || !Number.isFinite(totalPrice)) return null;
  const rem =
    remainingAmount != null && Number.isFinite(remainingAmount)
      ? Math.max(0, remainingAmount)
      : Math.max(0, totalPrice - (paidAmount ?? 0));
  if (rem <= 0) return `Ödendi · ${money(totalPrice)}`;
  const paid = paidAmount != null && Number.isFinite(paidAmount) ? Math.max(0, paidAmount) : 0;
  if (paid <= 0) return `${money(totalPrice)} · ödeme bekliyor`;
  return `${money(paid)} ödendi · ${money(rem)} kalan`;
}
