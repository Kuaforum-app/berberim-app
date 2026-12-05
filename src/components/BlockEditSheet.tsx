import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ApiError } from '../core/api/client';
import { confirm } from '../core/dialog';
import { hm, shiftTime } from '../core/format';
import { radius, spacing } from '../core/theme';
import { makeStyles, useTheme } from '../context/ThemeContext';
import type { TimeBlock } from '../models/types';
import * as panel from '../services/panelService';
import { useAction } from '../viewmodels/useAction';
import { Button, Chip, Field, Sheet } from './ui';

const STEP = 15;
const UZATMA = [15, 30, 60];

/** "2026-11-10T12:00:00" → "12:00" (23:59'u 24:00'e çevirmeden, hesap için). */
const timeOf = (iso: string) => iso.split('T')[1].slice(0, 5);

/**
 * Kapatılan saati düzenleme: başlangıç/bitiş, hızlı uzatma, açıklama, sil.
 * Kaydet yalnız değişen alanları PATCH'ler; randevu çakışmasında "yine de kapat" sorar.
 * `onChanged` her başarılı işlemden sonra çağrılır (takvim yenilensin).
 */
export function BlockEditSheet({ block, onClose, onChanged }: { block: TimeBlock | null; onClose: () => void; onChanged: () => void }) {
  const { colors, typography } = useTheme();
  const { busy, run } = useAction();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!block) return;
    setFrom(timeOf(block.startTime));
    setTo(timeOf(block.endTime));
    setReason(block.reason ?? '');
  }, [block]);

  if (!block) return <Sheet visible={false} title="" onClose={onClose}>{null}</Sheet>;

  const date = block.startTime.split('T')[0];
  const valid = to > from;
  const changes: { startTime?: string; endTime?: string; reason?: string } = {};
  if (from !== timeOf(block.startTime)) changes.startTime = `${date}T${from}:00`;
  if (to !== timeOf(block.endTime)) changes.endTime = `${date}T${to}:00`;
  if (reason.trim() !== (block.reason ?? '')) changes.reason = reason.trim();
  const dirty = Object.keys(changes).length > 0;

  async function save() {
    if (!block) return;
    const id = block.id;
    try {
      await panel.updateBlock(id, changes);
    } catch (e) {
      // Aralıkta onaylı randevu var: sunucu mesajını göster, istenirse zorla kaydet.
      const clash = e instanceof ApiError && e.status === 400 && /randevu var/i.test(e.message);
      if (!clash) {
        await run(() => Promise.reject(e), 'Kaydedilemedi');
        return;
      }
      if (!(await confirm('Bu aralıkta randevu var', e.message, 'Yine de kapat', true))) return;
      const ok = await run(() => panel.updateBlock(id, { ...changes, force: true }), 'Kaydedilemedi');
      if (!ok) return;
    }
    onChanged();
    onClose();
  }

  async function remove() {
    if (!block) return;
    const id = block.id;
    if (!(await confirm('Kapatılan saat silinsin mi?', 'Bu saatler tekrar randevuya açılır.', 'Sil', true))) return;
    const ok = await run(() => panel.deleteBlock(id).then(() => true), 'Silinemedi');
    if (!ok) return;
    onChanged();
    onClose();
  }

  return (
    <Sheet
      visible
      title="Kapatılan saat"
      onClose={onClose}
      footer={
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button label="Sil" icon="trash-outline" variant="danger" onPress={remove} disabled={busy} style={{ flex: 1 }} />
          <Button label="Kaydet" icon="checkmark" onPress={save} loading={busy} disabled={!dirty || !valid} style={{ flex: 2 }} />
        </View>
      }
    >
      {block.staffName ? <Text style={typography.caption}>{block.staffName}</Text> : null}
      <TimeStepper label="Başlangıç" value={from} onChange={setFrom} max={shiftTime(to, -STEP)} />
      <TimeStepper label="Bitiş" value={to} onChange={setTo} min={shiftTime(from, STEP)} />
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {UZATMA.map((dk) => (
          <Chip key={dk} label={`+${dk} dk`} onPress={() => setTo((t) => shiftTime(t, dk))} />
        ))}
      </View>
      {!valid ? <Text style={[typography.caption, { color: colors.danger }]}>Bitiş başlangıçtan sonra olmalı.</Text> : null}
      <Field label="Açıklama" value={reason} onChangeText={setReason} placeholder="Örn. Öğle arası" maxLength={120} />
    </Sheet>
  );
}

function TimeStepper({ label, value, onChange, min = '00:00', max = '23:59' }: { label: string; value: string; onChange: (v: string) => void; min?: string; max?: string }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const down = shiftTime(value, -STEP);
  const up = shiftTime(value, STEP);
  const canDown = down >= min && down !== value;
  const canUp = up <= max && up !== value;
  return (
    <View style={s.row}>
      <Text style={[typography.subtitle, { flex: 1 }]}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} 15 dakika erken`} disabled={!canDown} onPress={() => onChange(down)} style={s.btn}>
        <Ionicons name="remove" size={22} color={canDown ? colors.ink : colors.border} />
      </Pressable>
      <Text style={s.value} accessibilityLabel={`${label} ${hm(value)}`}>{hm(value)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} 15 dakika geç`} disabled={!canUp} onPress={() => onChange(up)} style={s.btn}>
        <Ionicons name="add" size={22} color={canUp ? colors.ink : colors.border} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  btn: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  value: { minWidth: 64, textAlign: 'center', fontSize: 20, fontWeight: '600', color: colors.ink },
}));
