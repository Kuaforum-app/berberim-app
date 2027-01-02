import React, { useCallback, useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Button, Chip, Empty, ErrorView, Field, ListScreen, Pill, Sheet } from '../../components/ui';
import { CustomersSkeleton } from '../../components/Skeleton';
import { PhoneField } from '../../components/PhoneField';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { notify } from '../../core/dialog';
import { hm, phoneText, relativeDay } from '../../core/format';
import { mapsLink } from '../../core/location';
import { isCustomerOverdue, overdueRecallMessage, overdueText, segmentMeta, visitIntervalText } from '../../core/musteri';
import { radius, spacing } from '../../core/theme';
import { openWhatsapp, reminderMessage } from '../../core/whatsapp';
import type { CustomerDirectoryItem, CustomerFilter } from '../../models/types';
import { pickPhoneContact } from '../../services/contactPicker';
import * as panel from '../../services/panelService';
import { loadBusinessSummary } from '../../viewmodels/usePlan';

const FILTERS: { key: CustomerFilter; label: string }[] = [
  { key: 'ALL', label: 'Tümü' },
  { key: 'UPCOMING', label: 'Yaklaşan' },
  { key: 'DUE', label: 'Gecikenler' },
  { key: 'NO_SHOW', label: 'Gelmeyenler' },
];

function pillTone(tone: string): 'pending' | 'done' | 'danger' | 'accent' {
  switch (tone) {
    case 'done': return 'done';
    case 'brand': return 'accent';
    case 'warning': return 'pending';
    case 'danger': return 'danger';
    default: return 'accent';
  }
}

export function CustomersScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const { session } = useSession();

  const [items, setItems] = useState<CustomerDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [filter, setFilter] = useState<CustomerFilter>('ALL');
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addNote, setAddNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [remindingId, setRemindingId] = useState<number | null>(null);
  const [recallingPhone, setRecallingPhone] = useState<string | null>(null);

  // Debounce search text
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 250);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await panel.getCustomerDirectory({ q: debouncedQ.trim() || undefined, filter });
      setItems(data);
    } catch (e: any) {
      setError(e?.message ?? 'Bir şeyler ters gitti.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [debouncedQ, filter]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const handleReminder = useCallback(async (item: CustomerDirectoryItem) => {
    if (item.nextAppointmentId == null || item.nextAppointmentStart == null) return;
    setRemindingId(item.nextAppointmentId);
    try {
      const biz = await loadBusinessSummary().catch(() => null);
      const locationUrl =
        biz?.latitude != null && biz?.longitude != null ? mapsLink(biz.latitude, biz.longitude) : null;
      const text = reminderMessage(
        item.name,
        session?.businessName ?? biz?.name,
        item.nextAppointmentStart,
        item.nextAppointmentManageUrl,
        { locationUrl, reminderNote: biz?.reminderNote },
      );
      const ok = await openWhatsapp(item.phone, text);
      if (!ok) {
        notify('WhatsApp açılamadı', 'Müşterinin telefon numarası yok ya da geçersiz.');
        return;
      }
      await panel.markReminded(item.nextAppointmentId);
      await load();
    } catch {
      notify('Hata', 'Hatırlatma gönderilemedi.');
    } finally {
      setRemindingId(null);
    }
  }, [session, load]);

  const handleRecall = useCallback(async (item: CustomerDirectoryItem) => {
    setRecallingPhone(item.phone);
    try {
      const biz = await loadBusinessSummary().catch(() => null);
      const text = overdueRecallMessage(item.name, session?.businessName ?? biz?.name, biz?.publicUrl);
      const ok = await openWhatsapp(item.phone, text);
      if (!ok) {
        notify('WhatsApp açılamadı', 'Müşterinin telefon numarası yok ya da geçersiz.');
      }
    } catch {
      notify('Hata', 'WhatsApp açılamadı.');
    } finally {
      setRecallingPhone(null);
    }
  }, [session]);

  const handlePickContact = useCallback(async () => {
    const picked = await pickPhoneContact();
    if (!picked) return;
    if (picked.name) setAddName(picked.name);
    if (picked.phone) setAddPhone(picked.phone);
  }, []);

  const handleSave = useCallback(async () => {
    if (!addName.trim() || !addPhone.trim()) return;
    setSaving(true);
    try {
      await panel.upsertCustomer({ fullName: addName.trim(), phone: addPhone.trim(), note: addNote.trim() || null });
      setAddOpen(false);
      setAddName('');
      setAddPhone('');
      setAddNote('');
      await load();
    } catch {
      notify('Hata', 'Müşteri kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  }, [addName, addPhone, addNote, load]);

  if (loading && items.length === 0) return <CustomersSkeleton />;
  if (error && items.length === 0) return <ErrorView message={error} onRetry={load} />;

  const emptyTitle =
    filter === 'DUE' ? 'Geciken müşteri yok' :
    filter === 'NO_SHOW' ? 'Gelmeyen müşteri yok' :
    filter === 'UPCOMING' ? 'Yaklaşan randevusu olan müşteri yok' :
    'Henüz müşteri yok';

  return (
    <View style={s.flex}>
      <ListScreen
        data={items}
        keyExtractor={(item) => item.phone}
        renderItem={({ item }) => {
          const seg = segmentMeta(item.segment);
          const interval = visitIntervalText(item.avgIntervalDays);
          const overdue = overdueText(item.overdueDays, item.expectedNextVisitDate);
          const isOverdue = isCustomerOverdue(item);
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => nav.navigate('CustomerDetail', { phone: item.phone, name: item.name })}
              style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
            >
              <View style={s.cardTop}>
                <Avatar name={item.name} size={40} />
                <View style={s.cardInfo}>
                  <Text style={typography.subtitle} numberOfLines={1}>{item.name}</Text>
                  <Text style={typography.caption}>{phoneText(item.phone)}</Text>
                </View>
                <View style={s.cardRight}>
                  <Pill label={seg.label} tone={pillTone(seg.tone)} />
                  {item.score != null ? (
                    <Text style={s.scoreBadge}>{item.score}/100</Text>
                  ) : null}
                </View>
              </View>
              <View style={s.cardSummary}>
                <Text style={typography.caption}>{item.completedCount} ziyaret</Text>
                {interval ? <Text style={typography.caption}> · {interval}</Text> : null}
                {overdue ? (
                  <Text style={[typography.caption, isOverdue && { color: colors.warning }]}> · {overdue}</Text>
                ) : null}
              </View>
              {item.note ? (
                <View style={s.noteRow}>
                  <Ionicons name="document-text-outline" size={13} color={colors.muted} />
                  <Text style={[typography.caption, { flex: 1 }]} numberOfLines={1}>{item.note}</Text>
                </View>
              ) : null}
              {item.nextAppointmentId != null && item.nextAppointmentStart != null ? (
                <View style={s.reminderStrip}>
                  <Text style={typography.caption}>
                    Sıradaki: {relativeDay(item.nextAppointmentStart.slice(0, 10))} {hm(item.nextAppointmentStart)}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={(e) => {
                      e.stopPropagation();
                      handleReminder(item);
                    }}
                    disabled={remindingId === item.nextAppointmentId}
                    style={({ pressed }) => [
                      s.reminderBtn,
                      item.nextAppointmentRemindedAt ? s.reminderBtnDone : s.reminderBtnPending,
                      pressed && { opacity: 0.7 },
                      remindingId === item.nextAppointmentId && { opacity: 0.5 },
                    ]}
                  >
                    {item.nextAppointmentRemindedAt ? (
                      <Text style={[s.reminderBtnText, { color: colors.done }]}>Hatırlatıldı ✓</Text>
                    ) : (
                      <>
                        <Ionicons name="chatbubble-ellipses-outline" size={13} color={colors.brand2} />
                        <Text style={[s.reminderBtnText, { color: colors.brand2 }]}>Hatırlat</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              ) : isOverdue ? (
                <View style={s.reminderStrip}>
                  <Text style={[typography.caption, { color: colors.warning, flex: 1 }]} numberOfLines={1}>
                    {overdue ?? 'Ziyaret zamanı geçti'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${item.name} müşterisini WhatsApp ile geri çağır`}
                    onPress={(e) => {
                      e.stopPropagation();
                      void handleRecall(item);
                    }}
                    disabled={recallingPhone === item.phone}
                    style={({ pressed }) => [
                      s.reminderBtn,
                      s.reminderBtnPending,
                      pressed && { opacity: 0.7 },
                      recallingPhone === item.phone && { opacity: 0.5 },
                    ]}
                  >
                    <Ionicons name="logo-whatsapp" size={13} color={colors.brand2} />
                    <Text style={[s.reminderBtnText, { color: colors.brand2 }]}>Geri çağır</Text>
                  </Pressable>
                </View>
              ) : null}
            </Pressable>
          );
        }}
        refreshing={refreshing}
        onRefresh={onRefresh}
        footer={
          items.length === 0 && !loading && !error ? (
            <Empty icon="people-outline" title={emptyTitle} text="Müşteriler randevu aldıkça ya da ekledikçe burada görünür." />
          ) : undefined
        }
      >
        {/* Arama */}
        <View style={s.searchWrap}>
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput
            style={s.searchInput}
            placeholder="Müşteri ara…"
            placeholderTextColor={colors.placeholder}
            value={q}
            onChangeText={setQ}
            autoCorrect={false}
          />
          {q.length > 0 ? (
            <Pressable accessibilityLabel="Temizle" onPress={() => setQ('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
        {/* Filtreler */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
          {FILTERS.map((f) => (
            <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
          ))}
        </ScrollView>
      </ListScreen>

      {/* Alt sabit düğme */}
      <View style={[s.bottomBar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <Button label="Yeni müşteri ekle" icon="person-add-outline" onPress={() => setAddOpen(true)} />
      </View>

      {/* Yeni müşteri Sheet */}
      <Sheet
        visible={addOpen}
        title="Yeni müşteri"
        onClose={() => setAddOpen(false)}
        footer={<Button label="Kaydet" onPress={handleSave} loading={saving} disabled={!addName.trim() || !addPhone.trim()} />}
      >
        <Button
          label="Rehberden seç"
          icon="book-outline"
          variant="secondary"
          small
          onPress={handlePickContact}
        />
        <Field
          label="Ad soyad"
          value={addName}
          onChangeText={setAddName}
          autoCapitalize="words"
          placeholder="Örn. Ayşe Yılmaz"
        />
        <PhoneField label="Telefon" value={addPhone} onChangeText={setAddPhone} />
        <Field
          label="Not (isteğe bağlı)"
          value={addNote}
          onChangeText={setAddNote}
          multiline
          maxLength={500}
          placeholder="Örn. boya formülü, saç kesim tercihi"
        />
      </Sheet>
    </View>
  );
}

const useStyles = makeStyles((colors, { shadow }) => ({
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    ...shadow,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardInfo: { flex: 1, gap: 2 },
  cardRight: { alignItems: 'flex-end', gap: 4 },
  scoreBadge: { fontSize: 11, fontWeight: '600', color: colors.muted },
  cardSummary: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.soft,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  reminderStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  reminderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  reminderBtnPending: { backgroundColor: colors.soft },
  reminderBtnDone: { backgroundColor: colors.doneSoft },
  reminderBtnText: { fontSize: 13, fontWeight: '600' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    minHeight: 46,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.ink, paddingVertical: 8 },
  filterRow: { gap: spacing.sm, paddingVertical: 2 },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: colors.cream,
    borderTopWidth: 0,
  },
}));
