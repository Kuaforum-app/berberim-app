import { useEffect, useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { confirm, notify } from '../core/dialog';
import { tidyAddress } from '../core/format';
import { isValidPhoneValue } from '../core/phone';
import { getCurrentLocation } from '../core/location';
import { toast } from '../core/toast';
import type { Business, BusinessAudience, BusinessCategory } from '../models/types';
import { planOf } from '../core/plan';
import { pickMedia } from '../services/mediaPicker';
import * as owner from '../services/ownerService';
import * as panel from '../services/panelService';
import { useAction } from './useAction';
import { resetPlanCache } from './usePlan';
import { useResource } from './useResource';
import { useDirty } from './useUnsavedGuard';

interface Form {
  name: string;
  phoneNumber: string;
  address: string;
  bio: string;
  instagramUrl: string;
  workStartTime: string;
  workEndTime: string;
  closedDays: number[];
  latitude: number | null;
  longitude: number | null;
  category: BusinessCategory | null;
  audience: BusinessAudience | null;
  reminderNote: string;
}

const toForm = (b: Business): Form => ({
  name: b.name,
  phoneNumber: b.phoneNumber ?? '',
  address: b.address ?? '',
  bio: b.bio ?? '',
  instagramUrl: b.instagramUrl ?? '',
  workStartTime: b.workStartTime.slice(0, 5),
  workEndTime: b.workEndTime.slice(0, 5),
  closedDays: b.closedDays,
  latitude: b.latitude,
  longitude: b.longitude,
  category: b.category ?? null,
  audience: b.audience ?? null,
  reminderNote: b.reminderNote ?? '',
});

/** İşletme profili: bilgiler, çalışma saatleri, logo/kapak ve galeri/video yönetimi. */
export function useBusinessEditor() {
  const { patchSession } = useSession();
  const { bump } = useBadge();
  const { busy, run } = useAction();
  const res = useResource(() => owner.getBusiness(), [], 'profile');
  const [form, setForm] = useState<Form | null>(null);
  const { isDirty, markClean } = useDirty(form);

  useEffect(() => {
    if (res.data && !form) setForm(toForm(res.data));
  }, [res.data, form]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const toggleDay = (d: number) => setForm((f) => (f ? { ...f, closedDays: f.closedDays.includes(d) ? f.closedDays.filter((x) => x !== d) : [...f.closedDays, d] } : f));

  const [locating, setLocating] = useState(false);
  /** "Şu an işletmedeyim": telefonun konumunu forma yazar (Kaydet ile kaydedilir). */
  async function takeCurrentLocation() {
    setLocating(true);
    try {
      const r = await getCurrentLocation();
      if (!r.ok) {
        notify('Konum', r.message);
        return;
      }
      setForm((f) => (f ? { ...f, latitude: r.latitude, longitude: r.longitude } : f));
      const weak = r.accuracy != null && r.accuracy > 100;
      toast(weak ? 'Konum alındı ama hassasiyeti düşük; işletmenin içinde tekrar dene' : 'İşletmenin konumu alındı, kaydetmeyi unutma');
    } finally {
      setLocating(false);
    }
  }

  /** Kaydedildiyse true (kurulum akışında ekran kapanır). */
  async function save(): Promise<boolean> {
    if (!form) return false;
    if (form.name.trim().length < 2) {
      notify('İşletme adı', 'İşletme adı en az 2 karakter olmalı.');
      return false;
    }
    if (form.phoneNumber.trim() && !isValidPhoneValue(form.phoneNumber, { landline: true })) {
      notify('Telefon', 'Telefon numarası geçersiz (ör. 5XX XXX XX XX ya da 216 123 45 67).');
      return false;
    }
    if (form.workEndTime <= form.workStartTime) {
      notify('Çalışma saatleri', 'Kapanış saati açılıştan sonra olmalı.');
      return false;
    }
    const b = await run(
      () =>
        owner.updateBusiness({
          name: form.name.trim(),
          phoneNumber: form.phoneNumber.trim(),
          address: tidyAddress(form.address),
          bio: form.bio.trim(),
          instagramUrl: form.instagramUrl.trim(),
          workStartTime: `${form.workStartTime}:00`,
          workEndTime: `${form.workEndTime}:00`,
          closedDays: form.closedDays,
          ...(form.latitude != null && form.longitude != null ? { latitude: form.latitude, longitude: form.longitude } : {}),
          ...(form.category ? { category: form.category } : {}),
          ...(form.audience ? { audience: form.audience } : {}),
          reminderNote: form.reminderNote.trim(),
        }),
      'Kaydedilemedi',
    );
    if (b) {
      res.setData(b);
      resetPlanCache();
      markClean();
      patchSession({ businessName: b.name, businessSlug: b.slug });
      bump();
      toast('İşletme profilin güncellendi');
      return true;
    }
    return false;
  }

  /** Logo veya kapak: önce dosya yüklenir, dönen adres profile yazılır. */
  async function changeImage(kind: 'avatarUrl' | 'coverImageUrl') {
    const [file] = await pickMedia();
    if (!file) return;
    const b = await run(async () => {
      const up = await panel.uploadFile(file);
      return owner.updateBusiness({ [kind]: up.url });
    }, 'Fotoğraf yüklenemedi');
    if (b) {
      res.setData(b);
      bump();
    }
  }

  async function addMedia() {
    const files = await pickMedia({ video: planOf(res.data).videoAllowed, multiple: true });
    if (files.length === 0) return;
    const b = await run(() => owner.addBusinessMedia(files), 'Yükleme başarısız');
    if (b) {
      res.setData(b);
      bump();
    }
  }

  async function removeMedia(url: string) {
    if (!(await confirm('Silinsin mi?', 'Bu dosya profilinden kaldırılır.', 'Sil', true))) return;
    const b = await run(() => owner.removeBusinessMedia(url), 'Silinemedi');
    if (b) {
      res.setData(b);
      bump();
    }
  }

  return { ...res, business: res.data, form, isDirty, set, toggleDay, busy, save, changeImage, addMedia, removeMedia, locating, takeCurrentLocation };
}
