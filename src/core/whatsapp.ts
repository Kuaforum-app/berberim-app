import { Linking } from 'react-native';

import { dayLong, hm, relativeDay } from './format';
import { parsePhone } from './phone';

/** wa.me bağlantısı: numara uluslararası rakamlarla ("905XXXXXXXXX"), metin hazır yazılı. Numara yoksa null. */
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
export function reminderMessage(customerName: string, businessName: string | null | undefined, startTime: string, manageUrl?: string | null): string {
  const ad = customerName.trim().split(/\s+/)[0] || '';
  const yer = businessName?.trim() ? ` ${businessName.trim()}` : '';
  const gun = relativeDay(startTime.slice(0, 10));
  const ne = gun === 'Bugün' ? 'bugün' : gun === 'Yarın' ? 'yarın' : gun;
  // Link: müşteri randevusunu başka cihazdan da açabilsin (web'deki Randevularım yalnız o cihazı listeler)
  const link = manageUrl ? ` Randevun: ${manageUrl}` : '';
  return `Merhaba ${ad}, ${ne} saat ${hm(startTime)}${yer} randevunu hatırlatırız. Gelemeyeceksen lütfen haber ver.${link}`;
}

/** Saati değiştirilen randevu için müşteriye gidecek hazır mesaj. */
export function rescheduleMessage(customerName: string, businessName: string | null | undefined, startTime: string): string {
  const ad = customerName.trim().split(/\s+/)[0] || '';
  const yer = businessName?.trim() ? ` ${businessName.trim()}` : '';
  return `Merhaba ${ad},${yer} randevunun saati değişti. Yeni saat: ${dayLong(startTime.slice(0, 10))} ${hm(startTime)}. Uymuyorsa lütfen haber ver.`;
}

/** Reddedilen istek için müşteriyi aynı hizmetlerle randevu sayfasına götüren link. businessUrl yoksa null. */
export function rebookUrl(businessUrl: string | null | undefined, serviceIds: number[], staffId: number | null): string | null {
  if (!businessUrl) return null;
  const parts: string[] = [];
  if (serviceIds.length > 0) parts.push('s=' + serviceIds.join(','));
  if (staffId != null) parts.push('p=' + String(staffId));
  if (parts.length === 0) return businessUrl;
  return `${businessUrl}?${parts.join('&')}`;
}

/** Reddedilen istek için müşteriye gidecek hazır mesaj. */
export function rebookMessage(customerName: string, businessName: string | null | undefined, startTime: string, reason: string | null, url: string): string {
  const ad = customerName.trim().split(/\s+/)[0] || '';
  const yer = businessName?.trim() ? `${businessName.trim()} olarak ` : '';
  return `Merhaba ${ad}, ${yer}${dayLong(startTime.slice(0, 10))} ${hm(startTime)} için isteğini maalesef karşılayamıyoruz${reason ? ` (${reason})` : ''}. Sana uygun başka bir saati buradan seçebilirsin: ${url}`;
}

/** Saat önerisi için müşteriye gidecek mesaj; link varsa onay / başka saat seçme linki eklenir. */
export function proposalMessage(customerName: string, businessName: string | null | undefined, oldStart: string, newStart: string, url: string | null | undefined): string {
  const ad = customerName.trim().split(/\s+/)[0] || '';
  const yer = businessName?.trim() ? ` ${businessName.trim()}` : '';
  const base = `Merhaba ${ad},${yer} randevunu ${dayLong(oldStart.slice(0, 10))} ${hm(oldStart)} yerine ${dayLong(newStart.slice(0, 10))} ${hm(newStart)} saatine almak istiyoruz.`;
  if (url) {
    return `${base} Buradan onaylayabilir ya da başka bir saat seçebilirsin; yanıt vermezsen randevun iptal olur: ${url}`;
  }
  return `${base} Uygun mu? Yanıtını bekliyoruz.`;
}

