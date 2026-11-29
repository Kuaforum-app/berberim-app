import { useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { confirm, notify } from '../core/dialog';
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
  /** Kombo: içindeki hizmetler */
  includes: number[];
}

const empty: Draft = { id: null, name: '', description: '', price: '', duration: '30', active: true, includes: [] };

/** Hizmet listesi + ekleme/düzenleme/pasife alma (sadece sahip). */
export function useServices() {
  const { bump } = useBadge();
  const { busy, run } = useAction();
  const res = useResource(() => owner.getAllServices(), [], 'staff');
  const [draft, setDraft] = useState<Draft | null>(null);

  const openNew = () => setDraft(empty);
  const openEdit = (s: Service) =>
    setDraft({ id: s.id, name: s.name, description: s.description ?? '', price: String(s.price), duration: s.durationMinutes ? String(s.durationMinutes) : '', active: s.active, includes: s.includesServiceIds ?? [] });
  const patch = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d));
  const toggleInclude = (id: number) =>
    setDraft((d) => (d ? { ...d, includes: d.includes.includes(id) ? d.includes.filter((x) => x !== id) : [...d.includes, id] } : d));

  async function save() {
    if (!draft) return;
    const price = Number(draft.price.replace(',', '.'));
    if (draft.name.trim().length < 2) return notify('Hizmet adı', 'Hizmet adını girin.');
    if (!Number.isFinite(price) || price < 0) return notify('Fiyat', 'Geçerli bir fiyat girin.');
    const dur = draft.duration.trim() ? Math.round(Number(draft.duration)) : null;
    if (dur !== null && (!Number.isFinite(dur) || dur < 5 || dur > 480)) return notify('Süre', 'Tahmini süre 5-480 dakika arasında olmalı (boş bırakılabilir).');
    const payload = { name: draft.name.trim(), description: draft.description.trim() || null, price, durationMinutes: dur, active: draft.active, includesServiceIds: draft.includes };
    const ok = await run(() => (draft.id == null ? owner.createService(payload) : owner.updateService(draft.id, payload)), 'Kaydedilemedi');
    if (ok) {
      setDraft(null);
      bump();
      await res.reload();
    }
  }

  async function remove() {
    if (!draft || draft.id == null) return;
    if (!(await confirm('Hizmet silinsin mi?', 'Pasife alınır; geçmiş randevular etkilenmez.', 'Sil', true))) return;
    const id = draft.id;
    await run(async () => {
      await owner.deleteService(id);
      return true;
    }, 'Silinemedi');
    setDraft(null);
    bump();
    await res.reload();
  }

  return { ...res, services: res.data ?? [], draft, openNew, openEdit, patch, toggleInclude, close: () => setDraft(null), save, remove, busy };
}
