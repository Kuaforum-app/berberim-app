/** Personelin seçebileceği ünvanlar. Serbest yazı yok: "İşletme sahibi" yalnız işletmeyi açan kişiye ait. */
export const STAFF_TITLES = [
  'Personel',
  'Kıdemli personel',
  'Usta',
  'Kalfa',
  'Çırak',
  'Berber',
  'Kuaför',
  'Stilist',
  'Renk uzmanı',
  'Güzellik uzmanı',
  'Estetisyen',
  'Manikür uzmanı',
  'Makyaj uzmanı',
  'Masaj terapisti',
] as const;

export const OWNER_TITLE = 'İşletme sahibi';

/** Sahiplik çağrıştıran ünvan (eski serbest yazılardan kalan): personelde gösterilmez, kaydedilmez. */
const OWNERISH = /sahib|sahip|patron|owner|yönetici|müdür/i;

/** Kişinin seçebileceği ünvanlar: sahip için başta "İşletme sahibi". */
export function titleOptions(isOwner: boolean): string[] {
  return isOwner ? [OWNER_TITLE, ...STAFF_TITLES] : [...STAFF_TITLES];
}

/** Kayıtlı ünvanı forma taşır: personelde sahiplik çağrıştıranı boşaltır, listede olmayan eskisi korunur. */
export function cleanTitle(title: string | null | undefined, isOwner: boolean): string {
  const t = (title ?? '').trim();
  if (!isOwner && OWNERISH.test(t)) return '';
  return t;
}
