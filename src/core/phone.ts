/**
 * Telefon: ülke kodu + yerel numara. Varsayılan Türkiye (+90), TR numarası "5XX XXX XX XX" biçiminde yazılır.
 * Sunucuya "+90 5XX XXX XX XX" gider; sunucu TR cep numarasını 5XXXXXXXXX, yabancıyı +4915123456789 olarak saklar.
 */
export interface Country {
  iso: string;
  flag: string;
  name: string;
  code: string;
  /** Yerel numaranın en fazla hane sayısı */
  max: number;
}

export const COUNTRIES: Country[] = [
  { iso: 'TR', flag: '🇹🇷', name: 'Türkiye', code: '90', max: 10 },
  { iso: 'DE', flag: '🇩🇪', name: 'Almanya', code: '49', max: 12 },
  { iso: 'NL', flag: '🇳🇱', name: 'Hollanda', code: '31', max: 9 },
  { iso: 'GB', flag: '🇬🇧', name: 'Birleşik Krallık', code: '44', max: 10 },
  { iso: 'FR', flag: '🇫🇷', name: 'Fransa', code: '33', max: 9 },
  { iso: 'BE', flag: '🇧🇪', name: 'Belçika', code: '32', max: 9 },
  { iso: 'AT', flag: '🇦🇹', name: 'Avusturya', code: '43', max: 12 },
  { iso: 'CH', flag: '🇨🇭', name: 'İsviçre', code: '41', max: 9 },
  { iso: 'SE', flag: '🇸🇪', name: 'İsveç', code: '46', max: 10 },
  { iso: 'DK', flag: '🇩🇰', name: 'Danimarka', code: '45', max: 8 },
  { iso: 'NO', flag: '🇳🇴', name: 'Norveç', code: '47', max: 8 },
  { iso: 'IT', flag: '🇮🇹', name: 'İtalya', code: '39', max: 11 },
  { iso: 'ES', flag: '🇪🇸', name: 'İspanya', code: '34', max: 9 },
  { iso: 'GR', flag: '🇬🇷', name: 'Yunanistan', code: '30', max: 10 },
  { iso: 'BG', flag: '🇧🇬', name: 'Bulgaristan', code: '359', max: 9 },
  { iso: 'AZ', flag: '🇦🇿', name: 'Azerbaycan', code: '994', max: 9 },
  { iso: 'GE', flag: '🇬🇪', name: 'Gürcistan', code: '995', max: 9 },
  { iso: 'RU', flag: '🇷🇺', name: 'Rusya', code: '7', max: 10 },
  { iso: 'UA', flag: '🇺🇦', name: 'Ukrayna', code: '380', max: 9 },
  { iso: 'IQ', flag: '🇮🇶', name: 'Irak', code: '964', max: 10 },
  { iso: 'SY', flag: '🇸🇾', name: 'Suriye', code: '963', max: 9 },
  { iso: 'IR', flag: '🇮🇷', name: 'İran', code: '98', max: 10 },
  { iso: 'SA', flag: '🇸🇦', name: 'Suudi Arabistan', code: '966', max: 9 },
  { iso: 'AE', flag: '🇦🇪', name: 'BAE', code: '971', max: 9 },
  { iso: 'QA', flag: '🇶🇦', name: 'Katar', code: '974', max: 8 },
  { iso: 'US', flag: '🇺🇸', name: 'ABD / Kanada', code: '1', max: 10 },
];

export const TURKEY = COUNTRIES[0];

/** "5XXXXXXXXX" → "5XX XXX XX XX"; diğer ülkeler 3'lü gruplar. */
export function formatNational(country: Country, digits: string): string {
  const d = digits.slice(0, country.max);
  if (country.iso === 'TR') {
    return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean).join(' ');
  }
  return d.replace(/(\d{3})(?=\d)/g, '$1 ');
}

/** Kayıtlı değeri ülke + yerel haneye ayırır ("+90 5…", "05…", "5XXXXXXXXX", "+4915…"). */
export function parsePhone(value: string | null | undefined): { country: Country; digits: string } {
  const raw = (value ?? '').trim();
  let d = raw.replace(/\D/g, '');
  if (raw.startsWith('+') || d.startsWith('00')) {
    if (d.startsWith('00')) d = d.slice(2);
    const match = [...COUNTRIES].sort((a, b) => b.code.length - a.code.length).find((c) => d.startsWith(c.code));
    if (match) return { country: match, digits: d.slice(match.code.length) };
    return { country: TURKEY, digits: d };
  }
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return { country: TURKEY, digits: d };
}

/** Sunucuya gidecek biçim: "+90 5XX XXX XX XX" (boşsa ""). */
export function composePhone(country: Country, digits: string): string {
  const d = digits.replace(/\D/g, '');
  return d ? `+${country.code} ${formatNational(country, d)}` : '';
}

/**
 * Yazılan/yapıştırılan metni tam değere çevirir. "+31 6…" ya da "0031 6…" yazılırsa ülke kendiliğinden seçilir;
 * ülke kodu tekrar yazılırsa ve baştaki 0 (ör. Hollanda "06…", Türkiye "05…") atılır, fazla hane kesilir.
 */
export function cleanPhoneInput(country: Country, text: string): string {
  const raw = text.trim();
  let d = raw.replace(/\D/g, '');
  if (raw.startsWith('+') || d.startsWith('00')) {
    if (d.startsWith('00')) d = d.slice(2);
    const p = parsePhone(`+${d}`);
    return composePhone(p.country, p.digits.replace(/^0/, '').slice(0, p.country.max));
  }
  if (d.startsWith(country.code) && d.length > country.max) d = d.slice(country.code.length);
  if (d.startsWith('0')) d = d.slice(1);
  return composePhone(country, d.slice(0, country.max));
}

/**
 * Geçerlilik: TR'de cep (5 ile başlayan 10 hane) ya da landline=true ise sabit hat da (2/3/4 ile başlayan 10 hane);
 * diğer ülkelerde 6-13 hane.
 */
export function isValidPhoneValue(value: string, opts: { landline?: boolean } = {}): boolean {
  const { country, digits } = parsePhone(value);
  if (country.iso === 'TR') return digits.length === 10 && (digits.startsWith('5') || (!!opts.landline && /^[234]/.test(digits)));
  return digits.length >= 6 && digits.length <= 13;
}

/** Ekranda gösterim: TR "05XX XXX XX XX", yabancı "+49 151 234 567 89". */
export function displayPhone(value: string | null | undefined): string {
  if (!value) return '';
  const { country, digits } = parsePhone(value);
  if (country.iso === 'TR' && digits.length === 10) return `0${formatNational(country, digits)}`;
  return `+${country.code} ${formatNational(country, digits)}`;
}
