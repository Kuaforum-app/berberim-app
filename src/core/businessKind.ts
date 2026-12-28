import type { BusinessAudience, BusinessCategory } from '../models/types';

/** İşletme türü seçenekleri (web'deki "Randevu al" filtreleriyle aynı sıra ve ad). */
export const CATEGORY_OPTIONS: { value: BusinessCategory; label: string }[] = [
  { value: 'KUAFOR', label: 'Kuaför' },
  { value: 'GUZELLIK', label: 'Güzellik salonu' },
  { value: 'MASAJ_SPA', label: 'Masaj ve spa' },
  { value: 'NAIL_ART', label: 'Nail art' },
];

/** Hizmet verilen kitle. */
export const AUDIENCE_OPTIONS: { value: BusinessAudience; label: string }[] = [
  { value: 'KADIN', label: 'Kadın' },
  { value: 'ERKEK', label: 'Erkek' },
  { value: 'KARMA', label: 'Kadın ve erkek' },
];
