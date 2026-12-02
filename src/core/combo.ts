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

/**
 * Seçilen tek işlemler bir paketin içindekilerin hepsini kapsıyorsa onları pakete çevirir
 * ("Saç kesimi" + "Sakal" → "Saç + sakal"). En çok parça içeren paket önce alınır; paket ayrı ayrı
 * toplamdan pahalıysa çevrilmez. Değişen bir şey yoksa aynı dizi döner.
 */
export function mergeIntoPackages(services: ComboService[], selectedIds: number[]): number[] {
  const pkgs = services
    .filter((s) => isPackage(s) && s.active !== false)
    .sort((a, b) => (b.includesServiceIds?.length ?? 0) - (a.includesServiceIds?.length ?? 0));
  let ids = selectedIds;
  for (const p of pkgs) {
    const parts = p.includesServiceIds ?? [];
    // Seçili paketin içindekiler de sayılır: "Saç + sakal" paketi + "Fön" → "Saç + sakal + fön"
    const covered = expandSelection(services, ids);
    if (ids.includes(p.id) || !parts.every((id) => covered.includes(id))) continue;
    if (p.price > partsTotal(services, parts).price) continue;
    // Pakete tamamen sığan seçimler (tek işlem ya da küçük paket) düşer, paket eklenir. En az iki
    // seçimi birleştirmiyorsa çevirme yok (zaten seçili büyük paketin içindeki küçük paket eklenmesin).
    const keep = ids.filter((id) => !expandSelection(services, [id]).every((x) => parts.includes(x)));
    if (ids.length - keep.length < 2) continue;
    ids = [...keep, p.id];
  }
  return ids;
}

/** Seçimdeki paketleri içindeki tek işlemlere açar (tekrarsız). */
export function expandSelection(services: ComboService[], selectedIds: number[]): number[] {
  const out: number[] = [];
  for (const id of selectedIds) {
    const s = services.find((x) => x.id === id);
    for (const part of s && isPackage(s) ? (s.includesServiceIds ?? []) : [id]) if (!out.includes(part)) out.push(part);
  }
  return out;
}

export interface UpgradeOffer {
  packageId: number;
  /** Eklenecek hizmetlerin adları ("Fön", "Fön + Cilt bakımı") */
  addNames: string;
  /** Şimdiki seçime göre fiyat farkı */
  diff: number;
  /** Eklenenler ayrı ayrı alınsa tutar */
  separate: number;
}

/**
 * Satış önerisi: seçimin TAMAMINI içeren ve üstüne bir şey ekleyen aktif paketler. En az ekleme
 * isteyen önce, sonra en ucuz fark; en fazla `max` tane. Tek hizmet seçiliyken yalnız tek hizmet
 * ekleyen paketler önerilir. `canBook` verilirse (ör. bu paketi yapan personel var mı) ona uymayan düşer.
 */
export function upgradeOffers(
  services: ComboService[],
  selectedIds: number[],
  canBook: (id: number) => boolean = () => true,
  max = 3,
): UpgradeOffer[] {
  const base = expandSelection(services, selectedIds);
  if (base.length === 0) return [];
  const current = selectedIds.reduce((t, id) => t + (services.find((s) => s.id === id)?.price ?? 0), 0);
  const name = (id: number) => services.find((s) => s.id === id)?.name;
  return services
    .filter((p) => isPackage(p) && p.active !== false && !selectedIds.includes(p.id) && canBook(p.id))
    .map((p) => ({ p, extra: (p.includesServiceIds ?? []).filter((id) => !base.includes(id)) }))
    .filter(({ p, extra }) => base.every((id) => p.includesServiceIds?.includes(id)) && extra.length > 0 && (base.length > 1 || extra.length === 1))
    .map(({ p, extra }) => ({
      packageId: p.id,
      addNames: extra.map(name).filter(Boolean).join(' + '),
      diff: p.price - current,
      separate: partsTotal(services, extra).price,
      n: extra.length,
    }))
    .sort((a, b) => a.n - b.n || a.diff - b.diff)
    .slice(0, max)
    .map(({ n: _n, ...o }) => o);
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
