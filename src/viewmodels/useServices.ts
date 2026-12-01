import { useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { partsTotal, suggestedPackagePrice, type PackageSuggestion } from '../core/combo';
import { confirm, notify } from '../core/dialog';
import { pickMedia } from '../services/mediaPicker';
import { uploadFile } from '../services/panelService';
import type { Service } from '../models/types';
import * as owner from '../services/ownerService';
import { useAction } from './useAction';
import { useResource } from './useResource';

interface Draft {
  id: number | null;
  name: string;
  description: string;
  price: string;
  duration: string;
  active: boolean;
  /** Paket: içindeki tek işlemler (tek işlemde boş) */
  includes: number[];
  /** Paket mi (tek işlem / paket ayrı düzenlenir) */
  isPackage: boolean;
  /** Paket fiyatı elle değiştirildi mi (değilse içerik değişince öneri fiyatı güncellenir) */
  priceTouched?: boolean;
  /** Uzmanlık fotoğrafı (müşteri sitesinde görünür); yoksa null */
  imageUrl: string | null;
}

const empty: Draft = { id: null, name: '', description: '', price: '', duration: '30', active: true, includes: [], isPackage: false, imageUrl: null };

/** Hizmet listesi + ekleme/düzenleme/pasife alma (sadece sahip). */
export function useServices() {
  const { bump } = useBadge();
  const { busy, run } = useAction();
  const res = useResource(() => owner.getAllServices(), [], 'staff');
  const [draft, setDraft] = useState<Draft | null>(null);

  const services = res.data ?? [];
  const openNew = () => setDraft(empty);
  /** Yeni paket: boş ya da öneriden (içerik, toplam fiyatın %10 altı ve toplam süre dolu gelir). */
  const openPackage = (sug?: PackageSuggestion) => {
    // Tek işlem olarak girilmiş "Saç + sakal" → aynı hizmet pakete çevrilir (id, fiyat, açıklama korunur)
    const old = sug?.convertId != null ? services.find((x) => x.id === sug.convertId) : undefined;
    if (old && sug) {
      setDraft({ id: old.id, name: old.name, description: old.description ?? '', price: old.price > 0 ? String(old.price) : String(suggestedPackagePrice(sug.sum)), duration: sug.minutes > 0 ? String(sug.minutes) : old.durationMinutes ? String(old.durationMinutes) : '', active: old.active, includes: sug.includes, isPackage: true, priceTouched: old.price > 0, imageUrl: old.imageUrl ?? null });
      return;
    }
    setDraft({
      ...empty,
      isPackage: true,
      name: sug?.name ?? '',
      includes: sug?.includes ?? [],
      price: sug ? String(suggestedPackagePrice(sug.sum)) : '',
      duration: sug && sug.minutes > 0 ? String(sug.minutes) : '',
    });
  };
  const openEdit = (s: Service) =>
    setDraft({
      id: s.id,
      name: s.name,
      description: s.description ?? '',
      price: String(s.price),
      duration: s.durationMinutes ? String(s.durationMinutes) : '',
      active: s.active,
      includes: s.includesServiceIds ?? [],
      isPackage: (s.includesServiceIds ?? []).length > 0,
      priceTouched: true,
      imageUrl: s.imageUrl ?? null,
    });
  const patch = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p, ...(p.price !== undefined ? { priceTouched: true } : {}) } : d));
  /** Pakete tek işlem ekle/çıkar; fiyat elle değişmediyse öneri fiyatı ve süre yeniden hesaplanır. */
  const toggleInclude = (id: number) =>
    setDraft((d) => {
      if (!d) return d;
      const includes = d.includes.includes(id) ? d.includes.filter((x) => x !== id) : [...d.includes, id];
      const t = partsTotal(services, includes);
      return {
        ...d,
        includes,
        ...(d.priceTouched ? {} : { price: includes.length ? String(suggestedPackagePrice(t.price)) : '', duration: t.minutes > 0 ? String(t.minutes) : d.duration }),
      };
    });

  async function save() {
    if (!draft) return;
    const price = Number(draft.price.replace(',', '.'));
    if (draft.name.trim().length < 2) return notify(draft.isPackage ? 'Paket adı' : 'Hizmet adı', draft.isPackage ? 'Paket adını girin (ör. Saç + sakal).' : 'Hizmet adını girin.');
    if (draft.isPackage && draft.includes.length < 2) return notify('Paket', 'Pakete en az iki tek işlem seç.');
    if (!Number.isFinite(price) || price < 0) return notify('Fiyat', 'Geçerli bir fiyat girin.');
    const dur = draft.duration.trim() ? Math.round(Number(draft.duration)) : null;
    if (dur !== null && (!Number.isFinite(dur) || dur < 5 || dur > 480)) return notify('Süre', 'Tahmini süre 5-480 dakika arasında olmalı (boş bırakılabilir).');
    const payload = { name: draft.name.trim(), description: draft.description.trim() || null, price, durationMinutes: dur, active: draft.active, includesServiceIds: draft.isPackage ? draft.includes : [], imageUrl: draft.imageUrl ?? '' };
    const ok = await run(() => (draft.id == null ? owner.createService(payload) : owner.updateService(draft.id, payload)), 'Kaydedilemedi');
    if (ok) {
      setDraft(null);
      bump();
      await res.reload();
    }
  }

  async function remove() {
    if (!draft || draft.id == null) return;
    if (!(await confirm(draft.isPackage ? 'Paket silinsin mi?' : 'Hizmet silinsin mi?', 'Pasife alınır; geçmiş randevular etkilenmez.', 'Sil', true))) return;
    const id = draft.id;
    await run(async () => {
      await owner.deleteService(id);
      return true;
    }, 'Silinemedi');
    setDraft(null);
    bump();
    await res.reload();
  }

  const [photoBusy, setPhotoBusy] = useState(false);
  /** Galeriden 4:5 kırpılmış fotoğraf seçip yükler; adres taslağa yazılır, "Kaydet" ile hizmete bağlanır. */
  async function pickPhoto() {
    const [file] = await pickMedia({ aspect: [4, 5] });
    if (!file) return;
    setPhotoBusy(true);
    try {
      const { url } = await uploadFile(file);
      patch({ imageUrl: url });
    } catch (e) {
      notify('Fotoğraf yüklenemedi', e instanceof Error ? e.message : 'Tekrar dene.');
    } finally {
      setPhotoBusy(false);
    }
  }
  const removePhoto = () => patch({ imageUrl: null });

  return { ...res, services, draft, pickPhoto, removePhoto, photoBusy, openNew, openPackage, openEdit, patch, toggleInclude, close: () => setDraft(null), save, remove, busy };
}
