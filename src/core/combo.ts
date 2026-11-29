/** Kombo hizmet kuralı: kombo ("Saç + Sakal") ile içindeki hizmet ("Saç") birlikte seçilemez; sunucu 400 verir. */
export interface ComboService {
  id: number;
  includesServiceIds?: number[] | null;
}

/** `id` seçilirse, zaten seçili hizmetlerden biriyle çakışır mı (biri ötekini içeriyorsa). */
export function comboConflict(services: ComboService[], selectedIds: number[], id: number): boolean {
  if (selectedIds.includes(id)) return false;
  const me = services.find((s) => s.id === id);
  return selectedIds.some((sel) => {
    const other = services.find((s) => s.id === sel);
    return !!(me?.includesServiceIds?.includes(sel) || other?.includesServiceIds?.includes(id));
  });
}
