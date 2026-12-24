import { useState } from 'react';

import { useBadge } from '../context/BadgeContext';
import { notify } from '../core/dialog';
import { isValidPhone } from '../core/format';
import { checkPassword } from '../core/password';
import * as owner from '../services/ownerService';
import { useAction } from './useAction';
import { useResource } from './useResource';

const blank = { fullName: '', email: '', password: '', phoneNumber: '', title: '' };

/** Çalışan ekleme, pasife alma ve şifre sıfırlama (sadece sahip). */
export function useStaffAdmin() {
  const { bump } = useBadge();
  const { busy, run } = useAction();
  const res = useResource(() => owner.getAllStaff(), [], 'staff');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(blank);
  const [resetFor, setResetFor] = useState<number | null>(null);
  const [newPw, setNewPw] = useState('');

  const patch = (p: Partial<typeof blank>) => setForm((f) => ({ ...f, ...p }));

  async function create() {
    if (form.fullName.trim().length < 2) return notify('Ad soyad', 'Personelin adını gir.');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return notify('E-posta', 'Geçerli bir e-posta gir.');
    const pw = checkPassword(form.password);
    if (!pw.ok) return notify('Şifre', pw.problem ?? 'Şifre yeterince güvenli değil.');
    if (form.phoneNumber.trim() && !isValidPhone(form.phoneNumber)) return notify('Telefon', 'Telefon numarası geçersiz.');
    const ok = await run(
      () =>
        owner.createStaff({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          password: form.password,
          phoneNumber: form.phoneNumber.trim() || undefined,
          title: form.title.trim() || undefined,
        }),
      'Personel eklenemedi',
    );
    if (ok) {
      setCreating(false);
      setForm(blank);
      bump();
      await res.reload();
    }
  }

  async function setActive(id: number, active: boolean) {
    const ok = await run(() => owner.updateStaff(id, { active }), 'Güncellenemedi');
    if (ok) {
      bump();
      await res.reload();
    }
  }

  async function resetPassword() {
    if (resetFor == null) return;
    const np = checkPassword(newPw);
    if (!np.ok) return notify('Şifre', np.problem ?? 'Şifre yeterince güvenli değil.');
    const ok = await run(() => owner.updateStaff(resetFor, { newPassword: newPw }), 'Şifre sıfırlanamadı');
    if (ok) {
      setResetFor(null);
      setNewPw('');
      notify('Şifre güncellendi', 'Yeni şifreyi personelle paylaşabilirsin.');
    }
  }

  return { ...res, staff: res.data ?? [], busy, creating, openCreate: () => setCreating(true), closeCreate: () => setCreating(false), form, patch, create, setActive, resetFor, openReset: setResetFor, closeReset: () => setResetFor(null), newPw, setNewPw, resetPassword };
}
