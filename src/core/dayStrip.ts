import { DAY_STEP, MAX_DAYS } from './dayRange.ts';

/**
 * Seçili günü şeridin içine alacak şekilde count'u DAY_STEP katlarına yuvarlayarak büyütür.
 * Asla küçültmez; seçili gün geçmişte, bugün ya da MAX_DAYS dışındaysa count aynen döner.
 */
export function stripCount(count: number, today: string, selected: string): number {
  const [ty, tm, td] = today.split('-').map(Number);
  const [sy, sm, sd] = selected.split('-').map(Number);
  const dayDiff = Math.floor((Date.UTC(sy, sm - 1, sd) - Date.UTC(ty, tm - 1, td)) / 86400000);

  // Geçmiş, bugün ya da MAX_DAYS dışı: dokunma.
  if (dayDiff < 0 || dayDiff >= MAX_DAYS) return count;

  // Zaten şerit içinde: asla küçültme.
  if (dayDiff < count) return count;

  // DAY_STEP katına yuvarlayarak genişlet, MAX_DAYS ile sınırla.
  const needed = Math.ceil((dayDiff + 1) / DAY_STEP) * DAY_STEP;
  return Math.min(needed, MAX_DAYS);
}
