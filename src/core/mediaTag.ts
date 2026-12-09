import type { MediaTag, Service } from '../models/types';

/** Gönderilerde video uzantısı (sunucu türü uzantıdan anlar). */
export const isVideoUrl = (u: string): boolean => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(u);

/** Bir adresin etiketini listeden bulur (etiket alanı gelmeyen eski sunucuda boş). */
export function tagOf(items: MediaTag[] | undefined, url: string): MediaTag | undefined {
  return items?.find((t) => t.url === url);
}

/** Karttaki tek satır: başlık, yoksa hizmet adı. Müşteri sayfasındaki kartla aynı kural. */
export function tagLabel(tag: MediaTag | undefined, services: Service[]): string | null {
  if (!tag) return null;
  return tag.caption?.trim() || services.find((s) => s.id === tag.serviceId)?.name || null;
}
