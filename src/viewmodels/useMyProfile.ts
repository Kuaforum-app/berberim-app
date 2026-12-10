import { useEffect, useState } from 'react';

import { useDirty } from './useUnsavedGuard';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { confirm, notify } from '../core/dialog';
import { checkPassword } from '../core/password';
import { isValidPhoneValue } from '../core/phone';
import { toast } from '../core/toast';
import { isVideoUrl } from '../core/mediaTag';
import { cleanTitle } from '../core/staffTitles';
import { planOf } from '../core/plan';
import { pickMedia } from '../services/mediaPicker';
import * as auth from '../services/authService';
import * as panel from '../services/panelService';
import { getPublicBusiness } from '../services/publicService';
import { useAction } from './useAction';
import { useResource } from './useResource';

interface Form {
  fullName: string;
  phoneNumber: string;
  title: string;
  bio: string;
  experienceYears: string;
  useBusinessHours: boolean;
  workStartTime: string;
  workEndTime: string;
  offDays: number[];
}

/** "Profilim": berberin kendi sayfası — bilgiler, çalışma saati, hizmetleri, işleri, şifre. */
export function useMyProfile() {
  const { patchSession } = useSession();
  const { bump } = useBadge();
  const { busy, run } = useAction();
  const me = useResource(() => panel.getMyProfile(), [], 'profile');
  const services = useResource(() => panel.getServices(), [], 'profile');
  const [form, setForm] = useState<Form | null>(null);
  const [serviceIds, setServiceIds] = useState<number[]>([]);
  const { isDirty, markClean } = useDirty(form ? { form, serviceIds } : null);
  /** İşletmenin açılış–kapanış saati: saat seçicisi bununla sınırlanır. */
  const [businessHours, setBusinessHours] = useState<{ open?: string | null; close?: string | null }>({});

  // Saatler sunucudan profille birlikte gelirse onu kullan; gelmiyorsa vitrin ucundan oku.
  // İkisi de yoksa sınır uygulanmaz: seçici tam listeyi gösterir, sunucu yine de denetler.
  const b = me.data?.business;
  useEffect(() => {
    if (!b) return;
    if (b.workStartTime || b.workEndTime) {
      setBusinessHours({ open: b.workStartTime, close: b.workEndTime });
      return;
    }
    let alive = true;
    getPublicBusiness(b.slug)
      .then((x) => alive && setBusinessHours({ open: x.workStartTime, close: x.workEndTime }))
      .catch(() => {
        /* yayında değilse ya da ulaşılamazsa sınırsız liste */
      });
    return () => {
      alive = false;
    };
  }, [b]);

  useEffect(() => {
    const p = me.data;
    if (p && !form) {
      setForm({
        fullName: p.fullName,
        phoneNumber: p.phoneNumber ?? '',
        title: cleanTitle(p.title, p.role === 'OWNER'),
        bio: p.bio ?? '',
        experienceYears: p.experienceYears != null ? String(p.experienceYears) : '',
        useBusinessHours: !p.workStartTime,
        workStartTime: (p.workStartTime ?? '09:00').slice(0, 5),
        workEndTime: (p.workEndTime ?? '19:00').slice(0, 5),
        offDays: p.offDays,
      });
      setServiceIds(p.serviceIds);
    }
  }, [me.data, form]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const toggleOff = (d: number) => setForm((f) => (f ? { ...f, offDays: f.offDays.includes(d) ? f.offDays.filter((x) => x !== d) : [...f.offDays, d] } : f));
  const toggleService = (id: number) => setServiceIds((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  /** Kaydedildiyse true (kurulum akışında ekran kapanır). */
  async function save(): Promise<boolean> {
    if (!form) return false;
    if (form.fullName.trim().length < 2) {
      notify('Ad soyad', 'Adını gir.');
      return false;
    }
    if (form.phoneNumber.trim() && !isValidPhoneValue(form.phoneNumber)) {
      notify('Telefon', 'Telefon numarası geçersiz (ör. 5XX XXX XX XX).');
      return false;
    }
    if (!form.useBusinessHours && form.workEndTime <= form.workStartTime) {
      notify('Çalışma saatleri', 'Bitiş saati başlangıçtan sonra olmalı.');
      return false;
    }
    const exp = form.experienceYears.trim() ? Number(form.experienceYears) : undefined;
    const p = await run(async () => {
      await panel.updateMyProfile({
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        title: form.title.trim(),
        bio: form.bio.trim(),
        experienceYears: exp,
        offDays: form.offDays,
        useBusinessHours: form.useBusinessHours,
        ...(form.useBusinessHours ? {} : { workStartTime: `${form.workStartTime}:00`, workEndTime: `${form.workEndTime}:00` }),
      });
      return panel.updateMyServices(serviceIds);
    }, 'Kaydedilemedi');
    if (p) {
      me.setData(p);
      markClean();
      patchSession({ fullName: p.fullName });
      bump();
      toast('Profilin güncellendi');
      return true;
    }
    return false;
  }

  async function changeAvatar() {
    const [file] = await pickMedia();
    if (!file) return;
    const p = await run(async () => {
      const up = await panel.uploadFile(file);
      return panel.updateMyProfile({ avatarUrl: up.url });
    }, 'Fotoğraf yüklenemedi');
    if (p) {
      me.setData(p);
      bump();
    }
  }

  async function addWork() {
    const files = await pickMedia({ multiple: true, video: planOf(me.data?.business).videoAllowed });
    if (files.length === 0) return;
    const before = new Set(me.data?.portfolioImages ?? []);
    const p = await run(() => panel.addPortfolio(files), 'Yükleme başarısız');
    if (p) {
      me.setData(p);
      startQueue(p.portfolioImages.filter((u) => !before.has(u)).map((url) => ({ url, video: isVideoUrl(url) })));
    }
  }

  async function removeWork(url: string) {
    if (!(await confirm('Silinsin mi?', 'Bu fotoğraf kaldırılır.', 'Sil', true))) return;
    const p = await run(() => panel.removePortfolio(url), 'Silinemedi');
    if (p) me.setData(p);
  }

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
  async function saveTag(serviceId: number | null, caption: string | null) {
    if (!tagging) return;
    const p = await run(() => panel.tagPortfolio(tagging.url, serviceId, caption), 'Etiket kaydedilemedi');
    if (p) {
      me.setData(p);
      nextTag();
    }
  }

  async function changePassword(oldPw: string, newPw: string): Promise<boolean> {
    const pw = checkPassword(newPw);
    if (!pw.ok) {
      notify('Şifre', pw.problem ?? 'Şifre yeterince güvenli değil.');
      return false;
    }
    // Sunucu yeni şifreyle birlikte diğer cihazların oturumunu kapatır ve bu cihaza yeni jeton verir.
    // Jeton gelmeyen (eski) sunucuda oturumlar kapanmaz; mesaj buna göre seçilir.
    const res = await run(async () => ({ othersSignedOut: await auth.changePassword(oldPw, newPw) }), 'Şifre değiştirilemedi');
    if (res) {
      notify(
        'Şifre değişti',
        res.othersSignedOut
          ? 'Yeni şifren kaydedildi. Diğer cihazlardaki oturumlar kapatıldı; oralarda yeni şifrenle tekrar giriş yapman gerekir.'
          : 'Yeni şifren kaydedildi.',
      );
    }
    return !!res;
  }

  return { ...me, businessHours, profile: me.data, services: (services.data ?? []).filter((s) => s.active), serviceIds, toggleService, form, isDirty, set, toggleOff, busy, save, changeAvatar, addWork, removeWork, changePassword, tagging, openTag: (url: string, video: boolean) => { setQueue([]); setTagging({ url, video }); }, closeTag: () => nextTag(), saveTag };
}
