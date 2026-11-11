import { request } from '../core/api/client';

/**
 * Müşterinin QR ile açtığı işletme vitrini. Giriş gerektirmez.
 * Burada yalnız açılış–kapanış saati için kullanılıyor: personelin çalışma saati seçicisi
 * işletmenin saatlerini aşmasın. Yayında olmayan işletmede istek başarısız olabilir;
 * çağıran taraf hatayı yutup sınırsız listeye düşer.
 */
export const getPublicBusiness = (slug: string): Promise<{ workStartTime?: string | null; workEndTime?: string | null }> =>
  request('GET', `/api/public/businesses/${encodeURIComponent(slug)}`, { auth: false });
