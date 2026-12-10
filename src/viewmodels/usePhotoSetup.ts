import { useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { confirm } from '../core/dialog';
import { toast } from '../core/toast';
import type { Business, Service, StaffProfile } from '../models/types';
import { planOf } from '../core/plan';
import { pickMedia } from '../services/mediaPicker';
import * as owner from '../services/ownerService';
import * as panel from '../services/panelService';
import { useAction } from './useAction';
import { useResource } from './useResource';

/**
 * Kurulumdaki fotoğraf adımı: profil fotoğrafı, kapak ve önceki işler (galeri).
 * Her seçim hemen yüklenip kaydedilir; ekranda ayrıca "kaydet" gerekmez.
 */
export function usePhotoSetup() {
  const { bump } = useBadge();
  const { busy, run } = useAction();
  const res = useResource<{ b: Business; me: StaffProfile; services: Service[] }>(async () => {
    const [b, me, services] = await Promise.all([owner.getBusiness(), panel.getMyProfile(), owner.getAllServices().catch(() => [] as Service[])]);
    return { b, me, services: services.filter((x) => x.active) };
  }, [], 'profile');
  /** Etiket penceresi açık olan gönderi; yeni eklenenler sırayla (queue) açılır. */
  const [tagging, setTagging] = useState<{ url: string; video: boolean; step?: string } | null>(null);
  const [queue, setQueue] = useState<{ url: string; video: boolean }[]>([]);
  const [queueSize, setQueueSize] = useState(0);
  /** Sıradaki yeni gönderiye geç; sıra bittiyse pencere kapanır. */
  function nextTag(rest = queue) {
    const [n, ...more] = rest;
    setQueue(more);
    setTagging(n ? { ...n, step: `${queueSize - more.length}/${queueSize}` } : null);
  }
  /** Yeni yüklenenler için etiket sırasını başlatır. */
  function startQueue(items: { url: string; video: boolean }[]) {
    if (items.length === 0) return;
    const [n, ...more] = items;
    setQueueSize(items.length);
    setQueue(more);
    setTagging({ ...n, step: items.length > 1 ? `1/${items.length}` : undefined });
  }

  const apply = (patch: Partial<{ b: Business; me: StaffProfile }>) => {
    if (res.data) res.setData({ ...res.data, ...patch });
    bump();
  };

  /** Sayfanın üstündeki yuvarlak fotoğraf. Sahibin kendi fotoğrafı boşsa ona da konur (ekipte de görünsün). */
  async function pickProfile() {
    const [file] = await pickMedia({ aspect: [1, 1] });
    if (!file) return;
    const out = await run(async () => {
      const up = await panel.uploadFile(file);
      const b = await owner.updateBusiness({ avatarUrl: up.url });
      const me = res.data?.me.avatarUrl ? res.data.me : await panel.updateMyProfile({ avatarUrl: up.url });
      return { b, me };
    }, 'Fotoğraf yüklenemedi');
    if (out) {
      apply(out);
      toast('Profil fotoğrafı eklendi');
    }
  }

  async function addWorks() {
    const files = await pickMedia({ multiple: true, video: planOf(res.data?.b).videoAllowed });
    if (files.length === 0) return;
    const before = new Set([...(res.data?.b.galleryImages ?? []), ...(res.data?.b.videos ?? [])]);
    const b = await run(() => owner.addBusinessMedia(files), 'Yükleme başarısız');
    if (b) {
      apply({ b });
      startQueue([...b.galleryImages.map((url) => ({ url, video: false })), ...b.videos.map((url) => ({ url, video: true }))].filter((x) => !before.has(x.url)));
      toast(files.length > 1 ? `${files.length} dosya eklendi` : 'Eklendi');
    }
  }

  async function removeWork(url: string) {
    if (!(await confirm('Silinsin mi?', 'Bu fotoğraf sayfandan kaldırılır.', 'Sil', true))) return;
    const b = await run(() => owner.removeBusinessMedia(url), 'Silinemedi');
    if (b) apply({ b });
  }

  async function saveTag(serviceId: number | null, caption: string | null) {
    if (!tagging) return;
    const b = await run(() => owner.tagBusinessMedia(tagging.url, serviceId, caption), 'Etiket kaydedilemedi');
    if (b) {
      apply({ b });
      nextTag();
      toast(serviceId || caption ? 'Etiketlendi' : 'Etiket kaldırıldı');
    }
  }

  const b = res.data?.b;
  return {
    ...res,
    busy,
    business: b ?? null,
    hasProfile: !!b?.avatarUrl,
    works: b?.galleryImages ?? [],
    videos: b?.videos ?? [],
    pickProfile,
    addWorks,
    removeWork,
    services: res.data?.services ?? [],
    tags: [...(b?.galleryItems ?? []), ...(b?.videoItems ?? [])],
    tagging,
    openTag: (url: string, video: boolean) => {
      setQueue([]);
      setTagging({ url, video });
    },
    closeTag: () => nextTag(),
    saveTag,
  };
}
