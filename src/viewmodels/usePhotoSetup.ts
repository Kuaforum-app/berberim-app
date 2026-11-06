import { useBadge } from '../context/BadgeContext';
import { confirm } from '../core/dialog';
import { toast } from '../core/toast';
import type { Business, StaffProfile } from '../models/types';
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
  const res = useResource<{ b: Business; me: StaffProfile }>(async () => {
    const [b, me] = await Promise.all([owner.getBusiness(), panel.getMyProfile()]);
    return { b, me };
  }, [], 'profile');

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

  async function pickCover() {
    const [file] = await pickMedia({ aspect: [16, 9] });
    if (!file) return;
    const b = await run(async () => {
      const up = await panel.uploadFile(file);
      return owner.updateBusiness({ coverImageUrl: up.url });
    }, 'Fotoğraf yüklenemedi');
    if (b) {
      apply({ b });
      toast('Kapak fotoğrafı eklendi');
    }
  }

  async function addWorks() {
    const files = await pickMedia({ multiple: true, video: true });
    if (files.length === 0) return;
    const b = await run(() => owner.addBusinessMedia(files), 'Yükleme başarısız');
    if (b) {
      apply({ b });
      toast(files.length > 1 ? `${files.length} dosya eklendi` : 'Eklendi');
    }
  }

  async function removeWork(url: string) {
    if (!(await confirm('Silinsin mi?', 'Bu fotoğraf sayfandan kaldırılır.', 'Sil', true))) return;
    const b = await run(() => owner.removeBusinessMedia(url), 'Silinemedi');
    if (b) apply({ b });
  }

  const b = res.data?.b;
  return {
    ...res,
    busy,
    business: b ?? null,
    hasProfile: !!b?.avatarUrl,
    hasCover: !!b?.coverImageUrl,
    works: b?.galleryImages ?? [],
    videos: b?.videos ?? [],
    pickProfile,
    pickCover,
    addWorks,
    removeWork,
  };
}
