/**
 * Paket (kombo) hizmetler: "Saç + sakal" gibi birden çok tek işlemi içeren hizmet.
 * Kural: paket ile içindeki tek işlem birlikte seçilemez; sunucu 400 verir.
 * Bu dosya web ve mobilde BİREBİR aynıdır.
 */
export interface ComboService {
  id: number;
  name: string;
  price: number;
  durationMinutes: number | null;
  active?: boolean;
  includesServiceIds?: number[] | null;
}

/** Paket mi (içinde başka hizmet var mı). */
export const isPackage = (s: ComboService): boolean => (s.includesServiceIds ?? []).length > 0;

/** `id` seçilirse, zaten seçili hizmetlerden biriyle çakışır mı (biri ötekini içeriyorsa). */
export function comboConflict(services: ComboService[], selectedIds: number[], id: number): boolean {
  if (selectedIds.includes(id)) return false;
  const me = services.find((s) => s.id === id);
  return selectedIds.some((sel) => {
    const other = services.find((s) => s.id === sel);
    return !!(me?.includesServiceIds?.includes(sel) || other?.includesServiceIds?.includes(id));
  });
}

/** Paketin içindeki hizmetler ayrı ayrı alınsa toplam fiyat ve süre. */
export function partsTotal(services: ComboService[], ids: number[]): { price: number; minutes: number } {
  const parts = ids.map((id) => services.find((s) => s.id === id)).filter((s): s is ComboService => !!s);
  return {
    price: parts.reduce((t, s) => t + s.price, 0),
    minutes: parts.reduce((t, s) => t + (s.durationMinutes ?? 0), 0),
  };
}

/** Paket fiyatı önerisi: ayrı ayrı toplamın ~%10 altı, 10'a yuvarlanmış. */
export const suggestedPackagePrice = (sum: number): number => Math.max(0, Math.round((sum * 0.9) / 10) * 10);

/** Hazır paket kalıpları: her parça, işletmenin tek işlemlerinden adı eşleşen biri olmalı. */
const TEMPLATES: { name: string; parts: RegExp[] }[] = [
  { name: 'Saç + sakal', parts: [/sa[çc]\s*(kes|tra[şs])/i, /sakal/i] },
  { name: 'Saç + yıkama + fön', parts: [/sa[çc]\s*(kes|tra[şs])/i, /y[ıi]kama|f[öo]n/i] },
  { name: 'Saç + sakal + yıkama', parts: [/sa[çc]\s*(kes|tra[şs])/i, /sakal/i, /y[ıi]kama/i] },
  { name: 'Boya + kesim', parts: [/boya|r[öo]fle|ombre/i, /sa[çc]\s*(kes|tra[şs])/i] },
  { name: 'Kaş + bıyık', parts: [/ka[şs]/i, /b[ıi]y[ıi]k/i] },
  { name: 'Manikür + pedikür', parts: [/manik[üu]r/i, /pedik[üu]r/i] },
  { name: 'Cilt bakımı + kaş', parts: [/cilt/i, /ka[şs]/i] },
  { name: 'Masaj + cilt bakımı', parts: [/masaj/i, /cilt/i] },
];

export interface PackageSuggestion {
  name: string;
  includes: number[];
  /** Ayrı ayrı toplam */
  sum: number;
  minutes: number;
  /** Aynı adda tek işlem olarak girilmiş hizmet varsa onun id'si: yeni paket yerine o pakete çevrilir. */
  convertId?: number;
}

/**
 * İşletmenin aktif tek işlemlerinden kurulabilen paket önerileri. Aynı içerikte ya da aynı adda paket
 * zaten varsa önerilmez; aynı adda TEK işlem varsa (eskiden "Saç + sakal" tek hizmet girilmiş) çevirme önerilir. Bir parça birden çok hizmetle eşleşirse ilki alınır.
 */
export function packageSuggestions(services: ComboService[]): PackageSuggestion[] {
  const singles = services.filter((s) => s.active !== false && !isPackage(s));
  const existingSets = new Set(services.filter(isPackage).map((s) => [...(s.includesServiceIds ?? [])].sort((a, b) => a - b).join(',')));
  const norm = (n: string) => n.replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');
  const out: PackageSuggestion[] = [];
  for (const t of TEMPLATES) {
    const same = services.find((s) => norm(s.name) === norm(t.name));
    if (same && isPackage(same)) continue;
    const ids: number[] = [];
    for (const re of t.parts) {
      const hit = singles.find((s) => s.id !== same?.id && re.test(s.name) && !ids.includes(s.id));
      if (!hit) break;
      ids.push(hit.id);
    }
    if (ids.length !== t.parts.length) continue;
    const key = [...ids].sort((a, b) => a - b).join(',');
    if (existingSets.has(key)) continue;
    existingSets.add(key);
    const { price, minutes } = partsTotal(services, ids);
    out.push({ name: same?.name ?? t.name, includes: ids, sum: price, minutes, ...(same ? { convertId: same.id } : {}) });
  }
  return out;
}
