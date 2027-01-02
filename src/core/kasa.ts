import type { CashCategory, CashEntryType, CashPaymentMethod } from '../models/types';

export type CashPeriodKey = 'today' | 'week' | 'month' | 'threeMonths';

export const CASH_PERIODS: { key: CashPeriodKey; label: string }[] = [
  { key: 'today', label: 'Bugün' },
  { key: 'week', label: 'Bu hafta' },
  { key: 'month', label: 'Bu ay' },
  { key: 'threeMonths', label: 'Son 3 ay' },
];

export interface CashCategoryInfo {
  key: CashCategory;
  type: CashEntryType;
  label: string;
  icon: string;
}

export const INCOME_CATEGORIES: CashCategoryInfo[] = [
  { key: 'PRODUCT_SALE', type: 'INCOME', label: 'Ürün satışı', icon: 'bag-handle-outline' },
  { key: 'PACKAGE_PAYMENT', type: 'INCOME', label: 'Paket tahsilatı', icon: 'layers-outline' },
  { key: 'OTHER_INCOME', type: 'INCOME', label: 'Diğer gelir', icon: 'add-circle-outline' },
];

export const EXPENSE_CATEGORIES: CashCategoryInfo[] = [
  { key: 'SUPPLIES', type: 'EXPENSE', label: 'Malzeme / Boya', icon: 'color-fill-outline' },
  { key: 'RENT', type: 'EXPENSE', label: 'Kira', icon: 'home-outline' },
  { key: 'BILLS', type: 'EXPENSE', label: 'Fatura', icon: 'flash-outline' },
  { key: 'SALARY', type: 'EXPENSE', label: 'Personel / Prim', icon: 'people-outline' },
  { key: 'EQUIPMENT', type: 'EXPENSE', label: 'Ekipman / Bakım', icon: 'build-outline' },
  { key: 'OTHER_EXPENSE', type: 'EXPENSE', label: 'Diğer gider', icon: 'receipt-outline' },
];

const CATEGORY_MAP: Record<CashCategory, CashCategoryInfo> = Object.fromEntries(
  [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES].map((c) => [c.key, c]),
) as Record<CashCategory, CashCategoryInfo>;

export const PAYMENT_METHODS: { key: CashPaymentMethod; label: string; icon: string }[] = [
  { key: 'CASH', label: 'Nakit', icon: 'cash-outline' },
  { key: 'CARD', label: 'Kart', icon: 'card-outline' },
  { key: 'TRANSFER', label: 'Havale', icon: 'swap-horizontal-outline' },
];

export function cashCategoryInfo(cat: CashCategory): CashCategoryInfo {
  return CATEGORY_MAP[cat] ?? { key: cat, type: 'EXPENSE', label: cat, icon: 'receipt-outline' };
}

export function paymentMethodLabel(method: CashPaymentMethod): string {
  return PAYMENT_METHODS.find((m) => m.key === method)?.label ?? method;
}

export function categoriesForType(type: CashEntryType): CashCategoryInfo[] {
  return type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Seçili döneme göre [from, to] ISO tarih aralığını hesaplar (yerel saat). */
export function cashPeriodRange(period: CashPeriodKey, now = new Date()): { from: string; to: string } {
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'today') {
    const iso = toIsoDate(to);
    return { from: iso, to: iso };
  }
  if (period === 'week') {
    const day = to.getDay(); // 0=Paz, 1=Pzt
    const diff = day === 0 ? 6 : day - 1;
    const start = new Date(to.getFullYear(), to.getMonth(), to.getDate() - diff);
    return { from: toIsoDate(start), to: toIsoDate(to) };
  }
  if (period === 'month') {
    const start = new Date(to.getFullYear(), to.getMonth(), 1);
    return { from: toIsoDate(start), to: toIsoDate(to) };
  }
  const start = new Date(to.getFullYear(), to.getMonth() - 2, 1);
  return { from: toIsoDate(start), to: toIsoDate(to) };
}

/** Kullanıcı girdisinden pozitif tutar ayrıştırır ("1.250,50" veya "450.5" → sayı; geçersizse null). */
export function parseCashAmount(raw: string): number | null {
  const trimmed = raw.trim().replace(/\s+/g, '');
  if (!trimmed) return null;
  let normalized = trimmed;
  if (normalized.includes(',') && normalized.includes('.')) {
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else if (normalized.includes(',')) {
    normalized = normalized.replace(',', '.');
  }
  const n = Number(normalized);
  if (!Number.isFinite(n) || n <= 0 || n > 9999999.99) return null;
  return Math.round(n * 100) / 100;
}

const SHORT_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

/** "2027-01-02" → "Bugün", "Dün" veya "2 Oca". */
export function formatCashDate(iso: string, now = new Date()): string {
  const today = toIsoDate(now);
  if (iso === today) return 'Bugün';
  const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (iso === toIsoDate(yest)) return 'Dün';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || !parts[1] || !parts[2]) return iso;
  const mon = SHORT_MONTHS[parts[1] - 1] ?? '';
  return `${parts[2]} ${mon}`;
}

/** Gider kategorisinin toplam gider içindeki yüzdesi (0–100). */
export function expenseSharePercent(categoryTotal: number, totalExpense: number): number {
  if (totalExpense <= 0 || categoryTotal <= 0) return 0;
  return Math.min(100, Math.round((categoryTotal / totalExpense) * 100));
}

export function signedMoneyText(amount: number, type: CashEntryType | 'NET'): string {
  const abs = Math.abs(amount);
  const formatted = `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(abs)} ₺`;
  if (type === 'INCOME') return `+${formatted}`;
  if (type === 'EXPENSE') return `−${formatted}`;
  if (amount > 0) return `+${formatted}`;
  if (amount < 0) return `−${formatted}`;
  return formatted;
}
