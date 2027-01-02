import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DetailSkeleton } from '../../components/Skeleton';
import { Button, Chip, Empty, ErrorView, Field, Pill, Screen, SectionTitle, Sheet } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { confirm, notify } from '../../core/dialog';
import { dayLong, hm, money, phoneText } from '../../core/format';
import {
  packageStatusMeta,
  paymentSummaryText,
  sessionProgressPercent,
  sessionRatioText,
} from '../../core/seansPaket';
import { radius, spacing } from '../../core/theme';
import { toast } from '../../core/toast';
import type { SessionPackageDetail, SessionPackageStatus } from '../../models/types';
import * as panel from '../../services/panelService';

export function SessionPackageDetailScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { isOwner } = useSession();
  const id = route.params?.id as number;

  const [detail, setDetail] = useState<SessionPackageDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Seans düşme penceresi
  const [useOpen, setUseOpen] = useState(false);
  const [useNote, setUseNote] = useState('');
  const [using, setUsing] = useState(false);

  // Düzenleme penceresi
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editTotalSessions, setEditTotalSessions] = useState('');
  const [editTotalPrice, setEditTotalPrice] = useState('');
  const [editPaidAmount, setEditPaidAmount] = useState('');
  const [editStatus, setEditStatus] = useState<SessionPackageStatus>('ACTIVE');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await panel.getSessionPackageDetail(id);
      setDetail(data);
    } catch (e: any) {
      setError(e?.message ?? 'Paket yüklenemedi.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    nav.setOptions({ title: detail?.summary.title ?? route.params?.title ?? 'Seans paketi' });
  }, [detail, route.params?.title, nav]);

  const openEdit = () => {
    if (!detail) return;
    const p = detail.summary;
    setEditTitle(p.title);
    setEditTotalSessions(String(p.totalSessions));
    setEditTotalPrice(p.totalPrice != null ? String(p.totalPrice) : '');
    setEditPaidAmount(p.paidAmount != null ? String(p.paidAmount) : '');
    setEditStatus(p.status);
    setEditNote(p.note ?? '');
    setEditOpen(true);
  };

  const handleUseSession = async () => {
    if (!detail) return;
    setUsing(true);
    try {
      const updated = await panel.useSessionPackage(detail.summary.id, { note: useNote.trim() || null });
      setDetail(updated);
      setUseOpen(false);
      setUseNote('');
      toast(
        updated.summary.status === 'COMPLETED'
          ? 'Son seans işlendi · Paket tamamlandı'
          : `${updated.summary.completedSessions}. seans işlendi`,
      );
    } catch (e: any) {
      notify('Seans düşülemedi', e?.message ?? 'İşlem başarısız.');
    } finally {
      setUsing(false);
    }
  };

  const handleUndoUsage = async (usageId: number, sessionNumber: number) => {
    if (!detail) return;
    const ok = await confirm(
      'Seansı geri al',
      `${sessionNumber}. seans kaydı silinecek ve kalan seans sayısı 1 artacak.`,
      'Geri al',
    );
    if (!ok) return;
    try {
      const updated = await panel.undoSessionUsage(detail.summary.id, usageId);
      setDetail(updated);
      toast('Seans kaydı geri alındı');
    } catch (e: any) {
      notify('Hata', e?.message ?? 'Seans geri alınamadı.');
    }
  };

  const handleSaveEdit = async () => {
    if (!detail) return;
    const sessions = Number.parseInt(editTotalSessions.trim(), 10);
    if (!editTitle.trim()) return notify('Paket adı', 'Paket adı boş olamaz.');
    if (!Number.isFinite(sessions) || sessions < detail.summary.completedSessions || sessions > 100) {
      return notify(
        'Seans sayısı',
        `Toplam seans ${detail.summary.completedSessions} ile 100 arasında olmalı.`,
      );
    }
    const parsedTotal = editTotalPrice.trim() ? Number(editTotalPrice.replace(',', '.')) : null;
    const parsedPaid = editPaidAmount.trim() ? Number(editPaidAmount.replace(',', '.')) : null;
    if (parsedTotal !== null && (!Number.isFinite(parsedTotal) || parsedTotal < 0)) {
      return notify('Toplam tutar', 'Geçerli bir tutar gir.');
    }
    if (parsedPaid !== null && (!Number.isFinite(parsedPaid) || parsedPaid < 0)) {
      return notify('Ödenen tutar', 'Geçerli bir tutar gir.');
    }
    if (parsedTotal !== null && parsedPaid !== null && parsedPaid > parsedTotal) {
      return notify('Ödeme', 'Ödenen tutar toplam tutardan fazla olamaz.');
    }

    setSaving(true);
    try {
      await panel.updateSessionPackage(detail.summary.id, {
        title: editTitle.trim(),
        totalSessions: sessions,
        totalPrice: parsedTotal,
        paidAmount: parsedPaid,
        status: editStatus,
        note: editNote.trim(),
      });
      setEditOpen(false);
      toast('Paket güncellendi');
      await load();
    } catch (e: any) {
      notify('Kaydedilemedi', e?.message ?? 'Güncelleme başarısız.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!detail) return;
    const ok = await confirm('Paketi sil', 'Bu seans paketi ve tüm seans geçmişi silinecek. Geri alınamaz.', 'Sil');
    if (!ok) return;
    try {
      await panel.deleteSessionPackage(detail.summary.id);
      toast('Paket silindi');
      nav.goBack();
    } catch (e: any) {
      notify('Silinemedi', e?.message ?? 'Paket silinemedi.');
    }
  };

  if (loading && !detail) return <DetailSkeleton />;
  if (error && !detail) return <ErrorView message={error} onRetry={load} />;
  if (!detail) return null;

  const { summary, usages } = detail;
  const meta = packageStatusMeta(summary.status);
  const pct = sessionProgressPercent(summary.completedSessions, summary.totalSessions);
  const payText = paymentSummaryText(summary.totalPrice, summary.paidAmount, summary.remainingAmount);
  const canUse = summary.status === 'ACTIVE' && summary.remainingSessions > 0;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load();
      }}
    >
      {/* Özet kartı */}
      <View style={s.heroCard}>
        <View style={s.heroTop}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={typography.heading}>{summary.title}</Text>
            <Text style={typography.caption}>
              {summary.customerName} · {phoneText(summary.customerPhone)}
            </Text>
          </View>
          <Pill label={meta.label} tone={meta.tone} />
        </View>

        <View style={s.progressBlock}>
          <View style={s.progressRow}>
            <Text style={typography.valueSm}>{sessionRatioText(summary.completedSessions, summary.totalSessions)}</Text>
            <Text style={typography.caption}>
              {summary.remainingSessions > 0 ? `${summary.remainingSessions} seans kaldı` : 'Tüm seanslar bitti'}
            </Text>
          </View>
          <View style={s.track}>
            <View
              style={[
                s.fill,
                { width: `${pct}%`, backgroundColor: summary.status === 'COMPLETED' ? colors.done : colors.brand2 },
              ]}
            />
          </View>
        </View>

        {payText ? (
          <View style={s.metaRow}>
            <Ionicons name="wallet-outline" size={16} color={colors.brand2} />
            <Text style={typography.body}>{payText}</Text>
          </View>
        ) : null}

        {summary.note ? (
          <View style={s.noteBox}>
            <Text style={typography.caption}>{summary.note}</Text>
          </View>
        ) : null}
      </View>

      {/* Eylemler */}
      <View style={{ gap: spacing.sm }}>
        {canUse ? (
          <Button
            label={`Seans kullan (${summary.completedSessions + 1}/${summary.totalSessions})`}
            icon="checkmark-circle-outline"
            onPress={() => setUseOpen(true)}
          />
        ) : null}
        <View style={s.actionRow}>
          <Button label="Düzenle / Ödeme" icon="create-outline" variant="secondary" small style={s.flex} onPress={openEdit} />
          <Button
            label="Müşteri kartı"
            icon="person-outline"
            variant="secondary"
            small
            style={s.flex}
            onPress={() => nav.navigate('CustomerDetail', { phone: summary.customerPhone, name: summary.customerName })}
          />
        </View>
      </View>

      {/* Seans geçmişi */}
      <SectionTitle title="Seans geçmişi" />
      {usages.length === 0 ? (
        <Empty icon="calendar-outline" title="Henüz seans kullanılmadı" text="İlk seans yapıldığında buradan tek dokunuşla düşebilirsin." />
      ) : (
        <View style={s.card}>
          {usages.map((u, idx) => (
            <View key={u.id} style={[s.usageRow, idx !== usages.length - 1 && s.usageDivider]}>
              <View style={s.badgeNum}>
                <Text style={s.badgeNumText}>{u.sessionNumber}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={typography.subtitle}>
                  {dayLong(u.usedAt.slice(0, 10))} · {hm(u.usedAt)}
                </Text>
                <Text style={typography.caption}>
                  {u.staffName || 'Personel'}
                  {u.note ? ` · ${u.note}` : ''}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${u.sessionNumber}. seansı geri al`}
                onPress={() => void handleUndoUsage(u.id, u.sessionNumber)}
                hitSlop={8}
                style={({ pressed }) => [s.undoBtn, pressed && { opacity: 0.65 }]}
              >
                <Text style={s.undoText}>Geri al</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {isOwner ? (
        <Button label="Seans paketini sil" variant="outlineDanger" icon="trash-outline" onPress={() => void handleDelete()} />
      ) : null}

      {/* Seans kullanma penceresi */}
      <Sheet
        visible={useOpen}
        title={`${summary.completedSessions + 1}. seansı işle`}
        onClose={() => setUseOpen(false)}
        footer={<Button label="Seansı onayla" icon="checkmark" onPress={() => void handleUseSession()} loading={using} />}
      >
        <Text style={typography.body}>
          {summary.customerName} — {summary.title} ({summary.completedSessions + 1}/{summary.totalSessions})
        </Text>
        <Field
          label="Seans notu (isteğe bağlı)"
          value={useNote}
          onChangeText={setUseNote}
          multiline
          maxLength={300}
          placeholder="Örn. bölge, cihaz ayarı, sonraki öneri"
        />
      </Sheet>

      {/* Düzenleme penceresi */}
      <Sheet
        visible={editOpen}
        title="Paketi düzenle"
        onClose={() => setEditOpen(false)}
        footer={<Button label="Kaydet" onPress={() => void handleSaveEdit()} loading={saving} />}
      >
        <Field label="Paket adı" value={editTitle} onChangeText={setEditTitle} />
        <Field
          label={`Toplam seans (en az ${summary.completedSessions})`}
          value={editTotalSessions}
          onChangeText={(v) => setEditTotalSessions(v.replace(/\D/g, '').slice(0, 3))}
          keyboardType="number-pad"
        />
        <View style={s.actionRow}>
          <View style={s.flex}>
            <Field label="Toplam tutar (₺)" value={editTotalPrice} onChangeText={setEditTotalPrice} keyboardType="decimal-pad" />
          </View>
          <View style={s.flex}>
            <Field label="Ödenen (₺)" value={editPaidAmount} onChangeText={setEditPaidAmount} keyboardType="decimal-pad" />
          </View>
        </View>
        {summary.totalPrice != null && summary.remainingAmount != null && summary.remainingAmount > 0 ? (
          <Button
            label={`Kalanı ödendi yap (${money(summary.totalPrice)})`}
            variant="secondary"
            small
            onPress={() => setEditPaidAmount(String(summary.totalPrice))}
          />
        ) : null}
        <View style={{ gap: spacing.xs }}>
          <Text style={typography.label}>Durum</Text>
          <View style={s.chipRow}>
            {(['ACTIVE', 'COMPLETED', 'CANCELED'] as SessionPackageStatus[]).map((st) => (
              <Chip
                key={st}
                label={packageStatusMeta(st).label}
                selected={editStatus === st}
                onPress={() => setEditStatus(st)}
              />
            ))}
          </View>
        </View>
        <Field label="Not" value={editNote} onChangeText={setEditNote} multiline maxLength={500} />
      </Sheet>
    </Screen>
  );
}

const useStyles = makeStyles((colors, { shadow }) => ({
  flex: { flex: 1 },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
    ...shadow,
  },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  progressBlock: { gap: 8 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  track: {
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  noteBox: {
    backgroundColor: colors.soft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  usageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  usageDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  badgeNum: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeNumText: { fontSize: 13, fontWeight: '700', color: colors.brand2 },
  undoBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.dangerSoft,
  },
  undoText: { fontSize: 12, fontWeight: '600', color: colors.danger },
}));
