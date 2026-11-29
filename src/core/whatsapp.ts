import { Linking } from 'react-native';

import { dayLong, hm } from './format';
import { parsePhone } from './phone';

/** wa.me bağlantısı: numara uluslararası rakamlarla ("905531804187"), metin hazır yazılı. Numara yoksa null. */
export function whatsappUrl(phone: string | null | undefined, text: string): string | null {
  const { country, digits } = parsePhone(phone);
  if (digits.length < 6) return null;
  return `https://wa.me/${country.code}${digits}?text=${encodeURIComponent(text)}`;
}

/** Onaylanan randevu için müşteriye gidecek hazır mesaj. */
export function approvalMessage(customerName: string, businessName: string | null | undefined, startTime: string): string {
  const ad = customerName.trim().split(/\s+/)[0] || '';
  const yer = businessName?.trim() ? `${businessName.trim()} ` : '';
  return `Merhaba ${ad}, ${yer}randevun onaylandı: ${dayLong(startTime.slice(0, 10))} saat ${hm(startTime)}. Görüşmek üzere!`;
}

/** WhatsApp'ı hazır mesajla açar (uygulama yoksa tarayıcıda wa.me açılır). Açılamazsa false. */
export async function openWhatsapp(phone: string | null | undefined, text: string): Promise<boolean> {
  const url = whatsappUrl(phone, text);
  if (!url) return false;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

/** Randevu öncesi hatırlatma: işletme dokununca müşteriye hazır WhatsApp mesajı. */
export function reminderMessage(customerName: string, businessName: string | null | undefined, startTime: string): string {
  const ad = customerName.trim().split(/\s+/)[0] || '';
  const yer = businessName?.trim() ? ` ${businessName.trim()}` : '';
  return `Merhaba ${ad}, bugün saat ${hm(startTime)}${yer} randevunu hatırlatırız. Gelemeyeceksen lütfen haber ver.`;
}

/** Saati değiştirilen randevu için müşteriye gidecek hazır mesaj. */
export function rescheduleMessage(customerName: string, businessName: string | null | undefined, startTime: string): string {
  const ad = customerName.trim().split(/\s+/)[0] || '';
  const yer = businessName?.trim() ? ` ${businessName.trim()}` : '';
  return `Merhaba ${ad},${yer} randevunun saati değişti. Yeni saat: ${dayLong(startTime.slice(0, 10))} ${hm(startTime)}. Uymuyorsa lütfen haber ver.`;
}
