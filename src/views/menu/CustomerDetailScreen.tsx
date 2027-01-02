import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { Linking, Pressable, Text, View } from 'react-native';

import { Avatar, Button, Chip, ErrorView, Field, Pill, Screen, SectionTitle, StatusBadge } from '../../components/ui';
import { DetailSkeleton } from '../../components/Skeleton';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { confirm, notify } from '../../core/dialog';
import { dayLong, hm, money, phoneText } from '../../core/format';
import { mapsLink } from '../../core/location';
import {
  customerWhatsappMessage,
  isCustomerOverdue,
  overdueRecallMessage,
  overdueText,
  segmentMeta,
  visitIntervalText,
} from '../../core/musteri';
import { radius, spacing } from '../../core/theme';
import { openWhatsapp, reminderMessage } from '../../core/whatsapp';
import { packageStatusMeta, sessionProgressPercent, sessionRatioText } from '../../core/seansPaket';
import type { CustomerDetail, SessionPackage } from '../../models/types';
import * as panel from '../../services/panelService';
import { loadBusinessSummary } from '../../viewmodels/usePlan';

function pillTone(tone: string): 'pending' | 'done' | 'danger' | 'accent' {
  switch (tone) {
    case 'done': return 'done';
    case 'brand': return 'accent';
    case 'warning': return 'pending';
    case 'danger': return 'danger';
    default: return 'accent';
  }
}

export function CustomerDetailScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { session, isOwner } = useSession();

  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [packages, setPackages] = useState<SessionPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);

  const phone = route.params?.phone as string;

  const load = useCallback(async () => {
    try {
      setError(null);
      const [data, pkgList] = await Promise.all([
        panel.getCustomerDetail(phone),
        panel.getSessionPackages({ phone }).catch(() => [] as SessionPackage[]),
      ]);
      setDetail(data);
      setPackages(pkgList);
      setEditName(data.summary.name);
      setEditNote(data.summary.note ?? '');
    } catch (e: any) {
      setError(e?.message ?? 'Bir şeyler ters gitti.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [phone]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Başlık
  useEffect(() => {
    nav.setOptions({ title: detail?.summary.name ?? route.params?.name ?? 'Müşteri' });
  }, [detail, route.params?.name, nav]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const handleReminder = useCallback(async () => {
    if (!detail) return;
    const { summary } = detail;
    if (summary.nextAppointmentId == null || summary.nextAppointmentStart == null) return;
    const biz = await loadBusinessSummary().catch(() => null);
    const locationUrl =
      biz?.latitude != null && biz?.longitude != null ? mapsLink(biz.latitude, biz.longitude) : null;
    const text = reminderMessage(
      summary.name,
      session?.businessName ?? biz?.name,
      summary.nextAppointmentStart,
      summary.nextAppointmentManageUrl,
      { locationUrl, reminderNote: biz?.reminderNote },
    );
    const ok = await openWhatsapp(summary.phone, text);
    if (!ok) {
      notify('WhatsApp açılamadı', 'Müşterinin telefon numarası yok ya da geçersiz.');
      return;
    }
    try {
      await panel.markReminded(summary.nextAppointmentId);
      await load();
    } catch {
      // sessiz
    }
  }, [detail, session, load]);

  const handleWhatsapp = useCallback(async () => {
    if (!detail) return;
    const text = customerWhatsappMessage(detail.summary.name, session?.businessName);
    await openWhatsapp(detail.summary.phone, text);
  }, [detail, session]);

  const handleRecall = useCallback(async () => {
    if (!detail) return;
    const biz = await loadBusinessSummary().catch(() => null);
    const text = overdueRecallMessage(detail.summary.name, session?.businessName ?? biz?.name, biz?.publicUrl);
    const ok = await openWhatsapp(detail.summary.phone, text);
    if (!ok) {
      notify('WhatsApp açılamadı', 'Müşterinin telefon numarası yok ya da geçersiz.');
    }
  }, [detail, session]);

  const handleSave = useCallback(async () => {
    if (!detail) return;
    setSaving(true);
    try {
      await panel.upsertCustomer({ fullName: editName.trim(), phone: detail.summary.phone, note: editNote.trim() || null });
      notify('Kaydedildi', 'Müşteri bilgisi güncellendi.');
      await load();
    } catch {
      notify('Hata', 'Kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  }, [detail, editName, editNote, load]);

  const handleDelete = useCallback(async () => {
    if (!detail) return;
    const ok = await confirm('Müşteriyi sil', 'Bu müşteri kaydı silinecek. Bu işlem geri alınamaz.');
    if (!ok) return;
    try {
      await panel.deleteCustomer(detail.summary.phone);
      nav.goBack();
    } catch {
      notify('Hata', 'Silinemedi.');
    }
  }, [detail, nav]);

  if (loading && !detail) return <DetailSkeleton />;
  if (error && !detail) return <ErrorView message={error} onRetry={load} />;
  if (!detail) return null;

  const { summary, favoriteServices, appointments } = detail;
  const seg = segmentMeta(summary.segment);
  const dirty = editName !== summary.name || editNote !== (summary.note ?? '');
  const overdue = overdueText(summary.overdueDays, summary.expectedNextVisitDate);
  const showRecall = summary.nextAppointmentId == null && isCustomerOverdue(summary);
  const hasDetailRows = !!(overdue || summary.lastVisitAt || summary.firstVisitAt || favoriteServices.length > 0);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
        {/* Üst kart */}
        <View style={s.headerCard}>
          <Avatar name={summary.name} size={52} />
          <View style={s.headerInfo}>
            <Text style={typography.heading}>{summary.name}</Text>
            <Text style={typography.caption}>{phoneText(summary.phone)}</Text>
          </View>
          <View style={s.headerRight}>
            <Pill label={seg.label} tone={pillTone(seg.tone)} />
            {summary.score != null ? (
              <Text style={s.scoreBadge}>{summary.score}/100</Text>
            ) : null}
          </View>
        </View>

        {/* Hızlı eylem çubuğu */}
        <View style={s.actions}>
          {summary.nextAppointmentId != null && summary.nextAppointmentStart != null ? (
            <Button
              label={summary.nextAppointmentRemindedAt ? 'Hatırlatmayı tekrar gönder' : 'WhatsApp hatırlatma gönder'}
              icon="logo-whatsapp"
              onPress={handleReminder}
            />
          ) : showRecall ? (
            <Button label="WhatsApp ile geri çağır" icon="logo-whatsapp" onPress={handleRecall} />
          ) : (
            <Button label="WhatsApp'tan yaz" icon="logo-whatsapp" onPress={handleWhatsapp} />
          )}
          <View style={s.actionRow}>
            <Button
              label="Ara"
              icon="call-outline"
              variant="secondary"
              small
              style={s.actionBtn}
              onPress={() => Linking.openURL('tel:' + summary.phone)}
            />
            <Button
              label="Randevu ekle"
              icon="calendar-outline"
              variant="secondary"
              small
              style={s.actionBtn}
              onPress={() => nav.navigate('ManualAppointment', { customerName: summary.name, customerPhone: summary.phone })}
            />
          </View>
        </View>

        {/* Sıradaki randevu kartı */}
        {summary.nextAppointmentStart ? (
          <View style={s.card}>
            <Text style={s.cardLabel}>Sıradaki randevu</Text>
            <Text style={typography.subtitle}>
              {dayLong(summary.nextAppointmentStart.slice(0, 10))} · {hm(summary.nextAppointmentStart)}
            </Text>
            {summary.nextAppointmentRemindedAt ? (
              <Text style={[typography.caption, { color: colors.done }]}>Hatırlatma gönderildi</Text>
            ) : null}
          </View>
        ) : null}

        {/* Seans paketleri */}
        <SectionTitle
          title="Seans paketleri"
          action={{
            label: '+ Paket ekle',
            onPress: () =>
              nav.navigate('SessionPackages', {
                openCreate: true,
                customerName: summary.name,
                customerPhone: summary.phone,
              }),
          }}
        />
        {packages.length === 0 ? (
          <Text style={typography.caption}>Bu müşteri için tanımlı seans paketi yok.</Text>
        ) : (
          <View style={s.card}>
            {packages.map((pkg, idx) => {
              const meta = packageStatusMeta(pkg.status);
              const pct = sessionProgressPercent(pkg.completedSessions, pkg.totalSessions);
              return (
                <Pressable
                  key={pkg.id}
                  accessibilityRole="button"
                  onPress={() => nav.navigate('SessionPackageDetail', { id: pkg.id, title: pkg.title })}
                  style={({ pressed }) => [
                    s.pkgRow,
                    idx !== packages.length - 1 && s.apptDivider,
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <View style={s.pkgTop}>
                    <Text style={[typography.subtitle, { flex: 1 }]} numberOfLines={1}>
                      {pkg.title}
                    </Text>
                    <Pill label={meta.label} tone={meta.tone} />
                  </View>
                  <View style={s.pkgMeta}>
                    <Text style={typography.caption}>{sessionRatioText(pkg.completedSessions, pkg.totalSessions)}</Text>
                    <Text style={typography.caption}>
                      {pkg.remainingSessions > 0 ? `${pkg.remainingSessions} kaldı` : 'Bitti'}
                    </Text>
                  </View>
                  <View style={s.pkgTrack}>
                    <View
                      style={[
                        s.pkgFill,
                        { width: `${pct}%`, backgroundColor: pkg.status === 'COMPLETED' ? colors.done : colors.brand2 },
                      ]}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Müşteri analizi */}
        <SectionTitle title="Müşteri analizi" />
        <View style={s.kpiGrid}>
          <View style={s.kpiCard}>
            <Text style={[typography.eyebrow, { color: colors.muted }]}>Tamamlanan</Text>
            <Text style={typography.valueLg}>{summary.completedCount}</Text>
          </View>
          <View style={s.kpiCard}>
            <Text style={[typography.eyebrow, { color: colors.muted }]}>Gelmedi</Text>
            <Text style={[typography.valueLg, summary.noShowCount > 0 && { color: colors.warning }]}>
              {summary.noShowCount}
            </Text>
          </View>
          <View style={s.kpiCard}>
            <Text style={[typography.eyebrow, { color: colors.muted }]}>Ortalama aralık</Text>
            <Text style={[typography.valueLg, { fontSize: 18 }]}>
              {visitIntervalText(summary.avgIntervalDays) ?? '—'}
            </Text>
          </View>
          <View style={s.kpiCard}>
            <Text style={[typography.eyebrow, { color: colors.muted }]}>Toplam harcama</Text>
            <Text style={[typography.valueLg, { fontSize: 18 }]}>{money(summary.totalSpent)}</Text>
          </View>
        </View>

        {/* Detay satırları */}
        {hasDetailRows ? (
          <View style={s.card}>
            {overdue ? (
              <View style={s.detailRow}>
                <Text style={typography.caption}>Beklenen sonraki ziyaret</Text>
                <Text style={[typography.caption, { color: summary.overdueDays != null && summary.overdueDays > 0 ? colors.warning : colors.ink }]}>
                  {overdue}
                </Text>
              </View>
            ) : null}
            {summary.lastVisitAt ? (
              <View style={s.detailRow}>
                <Text style={typography.caption}>Son ziyaret</Text>
                <Text style={typography.caption}>{dayLong(summary.lastVisitAt.slice(0, 10))}</Text>
              </View>
            ) : null}
            {summary.firstVisitAt ? (
              <View style={s.detailRow}>
                <Text style={typography.caption}>İlk ziyaret</Text>
                <Text style={typography.caption}>{dayLong(summary.firstVisitAt.slice(0, 10))}</Text>
              </View>
            ) : null}
            {favoriteServices.length > 0 ? (
              <View style={{ gap: spacing.xs }}>
                <Text style={typography.caption}>Sık aldığı hizmetler</Text>
                <View style={s.chipWrap}>
                  {favoriteServices.map((svc) => (
                    <Chip key={svc} label={svc} />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Kayıt ve not */}
        <SectionTitle title="Kayıt ve not" />
        <View style={s.card}>
          <Field
            label="Ad soyad"
            value={editName}
            onChangeText={setEditName}
            autoCapitalize="words"
          />
          <Field
            label="İşletme notu"
            value={editNote}
            onChangeText={setEditNote}
            multiline
            maxLength={500}
            hint="Boya formülü, kesim tercihi, hassasiyet vb. Sadece işletmen görür."
          />
          <Button
            label="Notu kaydet"
            variant="secondary"
            loading={saving}
            disabled={!dirty || !editName.trim()}
            onPress={handleSave}
          />
          {isOwner && summary.totalAppointments === 0 ? (
            <Button
              label="Müşteri kaydını sil"
              variant="ghost"
              onPress={handleDelete}
            />
          ) : null}
        </View>

        {/* Randevu geçmişi */}
        <SectionTitle title="Randevu geçmişi" />
        {appointments.length === 0 ? (
          <Text style={typography.caption}>Henüz randevu kaydı yok.</Text>
        ) : (
          <View style={s.card}>
            {appointments.map((a, idx) => (
              <View key={a.id} style={[s.apptRow, idx !== appointments.length - 1 && s.apptDivider]}>
                <View style={s.apptInfo}>
                  <Text style={typography.caption}>
                    {dayLong(a.startTime.slice(0, 10))} · {hm(a.startTime)}
                  </Text>
                  <Text style={typography.subtitle} numberOfLines={1}>
                    {a.services.map((x) => x.name).join(', ') || 'Randevu'}
                  </Text>
                  <Text style={typography.caption}>
                    {a.staffName} · {money(a.totalPrice)}
                  </Text>
                </View>
                <StatusBadge status={a.status} />
              </View>
            ))}
          </View>
        )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerInfo: { flex: 1, gap: 2 },
  headerRight: { alignItems: 'flex-end', gap: 4 },
  scoreBadge: { fontSize: 11, fontWeight: '600', color: colors.muted },
  actions: { gap: spacing.sm },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  actionBtn: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  cardLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 1, color: colors.muted },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  kpiCard: {
    flex: 1,
    minWidth: '48%',
    maxWidth: '50%',
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  apptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  apptDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  apptInfo: { flex: 1, gap: 2 },
  pkgRow: { gap: 6, paddingVertical: spacing.sm },
  pkgTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pkgMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pkgTrack: { height: 6, borderRadius: radius.pill, backgroundColor: colors.soft, overflow: 'hidden' },
  pkgFill: { height: '100%', borderRadius: radius.pill },
}));
