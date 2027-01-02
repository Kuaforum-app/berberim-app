import { cleanPhoneInput, isValidPhoneValue, parsePhone, TURKEY } from './phone.ts';

export interface RawContactPhone {
  label?: string;
  number?: string;
}

export interface RawContactDetails {
  fullName?: string | null;
  givenName?: string | null;
  familyName?: string | null;
  phones?: RawContactPhone[] | null;
}

export interface PickedContact {
  name: string;
  phone: string;
}

const MOBILE_LABEL_RE = /mobile|cep|cell|main|whatsapp/i;

/**
 * Cihaz rehberinden gelen ham kişiden ad ve temizlenmiş telefon numarasını çıkarır.
 * Birden fazla numara varsa geçerli cep numarasını ("mobile"/"cep" etiketli olanı öncelikleyerek) seçer.
 */
export function extractContactChoice(details: RawContactDetails | null | undefined): PickedContact {
  if (!details) return { name: '', phone: '' };

  const full = (details.fullName ?? '').trim();
  const joined = [details.givenName, details.familyName]
    .map((p) => (p ?? '').trim())
    .filter(Boolean)
    .join(' ');
  const name = full || joined;

  const rawPhones = (details.phones ?? []).filter((p) => !!p?.number?.trim());
  const candidates: { phone: string; valid: boolean; mobileLabel: boolean }[] = [];
  const seen = new Set<string>();

  for (const entry of rawPhones) {
    const cleaned = cleanPhoneInput(TURKEY, entry.number ?? '');
    if (!cleaned) continue;
    const { country, digits } = parsePhone(cleaned);
    const key = `${country.code}:${digits}`;
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push({
      phone: cleaned,
      valid: isValidPhoneValue(cleaned),
      mobileLabel: MOBILE_LABEL_RE.test(entry.label ?? ''),
    });
  }

  const best =
    candidates.find((c) => c.valid && c.mobileLabel) ??
    candidates.find((c) => c.valid) ??
    candidates[0];

  return {
    name,
    phone: best?.phone ?? '',
  };
}
