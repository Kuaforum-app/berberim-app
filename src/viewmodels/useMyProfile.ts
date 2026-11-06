import { useEffect, useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { confirm, notify } from '../core/dialog';
import { checkPassword } from '../core/password';
import { isValidPhoneValue } from '../core/phone';
import { toast } from '../core/toast';
import { pickMedia } from '../services/mediaPicker';
import * as auth from '../services/authService';
import * as panel from '../services/panelService';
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

  useEffect(() => {
    const p = me.data;
    if (p && !form) {
      setForm({
        fullName: p.fullName,
        phoneNumber: p.phoneNumber ?? '',
        title: p.title ?? '',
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
      notify('Ad soyad', 'Adınızı girin.');
      return false;
    }
    if (form.phoneNumber.trim() && !isValidPhoneValue(form.phoneNumber)) {
      notify('Telefon', 'Telefon numarası geçersiz (ör. 553 180 41 87).');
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
    const files = await pickMedia({ multiple: true });
    if (files.length === 0) return;
    const p = await run(() => panel.addPortfolio(files), 'Yükleme başarısız');
    if (p) me.setData(p);
  }

  async function removeWork(url: string) {
    if (!(await confirm('Silinsin mi?', 'Bu fotoğraf kaldırılır.', 'Sil', true))) return;
    const p = await run(() => panel.removePortfolio(url), 'Silinemedi');
    if (p) me.setData(p);
  }

  async function changePassword(oldPw: string, newPw: string): Promise<boolean> {
    const pw = checkPassword(newPw);
    if (!pw.ok) {
      notify('Şifre', pw.problem ?? 'Şifre yeterince güvenli değil.');
      return false;
    }
    const ok = await run(async () => {
      await auth.changePassword(oldPw, newPw);
      return true;
    }, 'Şifre değiştirilemedi');
    if (ok) notify('Şifre değişti', 'Yeni şifren kaydedildi.');
    return !!ok;
  }

  return { ...me, profile: me.data, services: (services.data ?? []).filter((s) => s.active), serviceIds, toggleService, form, set, toggleOff, busy, save, changeAvatar, addWork, removeWork, changePassword };
}
