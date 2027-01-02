import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PhoneField } from '../../components/PhoneField';
import { CustomersSkeleton } from '../../components/Skeleton';
import { Button, Chip, Empty, ErrorView, Field, ListScreen, Pill, Sheet } from '../../components/ui';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { notify } from '../../core/dialog';
import { isValidPhone, phoneText } from '../../core/format';
import {
  PACKAGE_SESSION_PRESETS,
  packageStatusMeta,
  paymentSummaryText,
  sessionProgressPercent,
  sessionRatioText,
} from '../../core/seansPaket';
import { radius, spacing } from '../../core/theme';
import { toast } from '../../core/toast';
import type { Service, SessionPackage, SessionPackageStatus } from '../../models/types';
import { pickPhoneContact } from '../../services/contactPicker';
import * as panel from '../../services/panelService';

type FilterKey = 'ACTIVE' | 'COMPLETED' | 'CANCELED' | 'ALL';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'ACTIVE', label: 'Aktif' },
  { key: 'COMPLETED', label: 'Tamamlanan' },
  { key: 'CANCELED', label: 'İptal' },
  { key: 'ALL', label: 'Tümü' },
];

export function SessionPackagesScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const route = useRoute<any>();

  const [items, setItems] = useState<SessionPackage[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>('ACTIVE');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [usingId, setUsingId] = useState<number | null>(null);

  // Yeni paket formu (müşteri detayından "+ Paket ekle" ile gelindiyse dolu başlar)
  const [addOpen, setAddOpen] = useState(Boolean(route.params?.openCreate));
  const [customerName, setCustomerName] = useState<string>(route.params?.customerName ?? '');
  const [customerPhone, setCustomerPhone] = useState<string>(route.params?.customerPhone ?? '');
  const [title, setTitle] = useState('');
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [totalSessions, setTotalSessions] = useState('8');
  const [totalPrice, setTotalPrice] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 250);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await panel.getSessionPackages({
        status: filter as SessionPackageStatus | 'ALL',
        q: debouncedQ.trim() || undefined,
      });
      setItems(data);
    } catch (e: any) {
      setError(e?.message ?? 'Seans paketleri yüklenemedi.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter, debouncedQ]);

  useFocusEffect(
    useCallback(() => {
      void load();
      panel
        .getServices()
        .then((list) => setServices(list.filter((sv) => sv.active)))
        .catch(() => undefined);
    }, [load]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load();
  }, [load]);

  const handleQuickUse = useCallback(
    async (pkg: SessionPackage) => {
      setUsingId(pkg.id);
      try {
        const res = await panel.useSessionPackage(pkg.id, {});
        toast(
          res.summary.status === 'COMPLETED'
            ? `${pkg.title} tamamlandı (${res.summary.completedSessions}/${res.summary.totalSessions})`
            : `Seans işlendi (${res.summary.completedSessions}/${res.summary.totalSessions})`,
        );
        await load();
      } catch (e: any) {
        notify('Seans düşülemedi', e?.message ?? 'İşlem tamamlanamadı.');
      } finally {
        setUsingId(null);
      }
    },
    [load],
  );

  const handlePickContact = useCallback(async () => {
    const picked = await pickPhoneContact();
    if (!picked) return;
    if (picked.name) setCustomerName(picked.name);
    if (picked.phone) setCustomerPhone(picked.phone);
  }, []);

  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setTitle('');
    setServiceId(null);
    setTotalSessions('8');
    setTotalPrice('');
    setPaidAmount('');
    setNote('');
  };

  const handleCreate = useCallback(async () => {
    const sessions = Number.parseInt(totalSessions.trim(), 10);
    if (!customerName.trim()) return notify('Müşteri adı', 'Müşterinin adını yaz.');
    if (!isValidPhone(customerPhone)) return notify('Telefon', 'Geçerli bir telefon numarası gir.');
    if (!title.trim()) return notify('Paket adı', 'Örn. Lazer Epilasyon ya da Cilt Bakımı yaz.');
    if (!Number.isFinite(sessions) || sessions < 1 || sessions > 100) {
      return notify('Seans sayısı', 'Seans sayısı 1 ile 100 arasında olmalı.');
    }

    const parsedTotal = totalPrice.trim() ? Number(totalPrice.replace(',', '.')) : null;
    const parsedPaid = paidAmount.trim() ? Number(paidAmount.replace(',', '.')) : null;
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
      await panel.createSessionPackage({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        title: title.trim(),
        serviceId,
        totalSessions: sessions,
        totalPrice: parsedTotal,
        paidAmount: parsedPaid,
        note: note.trim() || null,
      });
      setAddOpen(false);
      resetForm();
      toast('Seans paketi oluşturuldu');
      await load();
    } catch (e: any) {
      notify('Kaydedilemedi', e?.message ?? 'Seans paketi oluşturulamadı.');
    } finally {
      setSaving(false);
    }
  }, [customerName, customerPhone, title, serviceId, totalSessions, totalPrice, paidAmount, note, load]);

  if (loading && items.length === 0) return <CustomersSkeleton />;
  if (error && items.length === 0) return <ErrorView message={error} onRetry={load} />;

  const emptyTitle =
    filter === 'ACTIVE'
      ? 'Aktif seans paketi yok'
      : filter === 'COMPLETED'
        ? 'Tamamlanan paket yok'
        : filter === 'CANCELED'
          ? 'İptal edilen paket yok'
          : 'Henüz seans paketi yok';

  return (
    <View style={s.flex}>
      <ListScreen
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => {
          const meta = packageStatusMeta(item.status);
          const pct = sessionProgressPercent(item.completedSessions, item.totalSessions);
          const payText = paymentSummaryText(item.totalPrice, item.paidAmount, item.remainingAmount);
          const isActive = item.status === 'ACTIVE' && item.remainingSessions > 0;
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => nav.navigate('SessionPackageDetail', { id: item.id, title: item.title })}
              style={({ pressed }) => [s.card, pressed && { opacity: 0.88 }]}
            >
              <View style={s.cardHead}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={typography.subtitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={typography.caption} numberOfLines={1}>
                    {item.customerName} · {phoneText(item.customerPhone)}
                  </Text>
                </View>
                <Pill label={meta.label} tone={meta.tone} />
              </View>

              <View style={s.progressWrap}>
                <View style={s.progressRow}>
                  <Text style={s.ratioText}>{sessionRatioText(item.completedSessions, item.totalSessions)}</Text>
                  <Text style={typography.caption}>
                    {item.remainingSessions > 0 ? `${item.remainingSessions} seans kaldı` : 'Bitti'}
                  </Text>
                </View>
                <View style={s.track}>
                  <View style={[s.fill, { width: `${pct}%`, backgroundColor: item.status === 'COMPLETED' ? colors.done : colors.brand2 }]} />
                </View>
              </View>

              {payText ? <Text style={typography.caption}>{payText}</Text> : null}

              {isActive ? (
                <View style={s.cardFoot}>
                  <Text style={[typography.caption, { flex: 1 }]} numberOfLines={1}>
                    {item.note ?? 'Seans geçmişini görmek için dokun'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${item.title} paketinden 1 seans düş`}
                    disabled={usingId === item.id}
                    onPress={(e) => {
                      e.stopPropagation();
                      void handleQuickUse(item);
                    }}
                    style={({ pressed }) => [
                      s.useBtn,
                      pressed && { opacity: 0.75 },
                      usingId === item.id && { opacity: 0.5 },
                    ]}
                  >
                    <Ionicons name="checkmark-circle-outline" size={15} color={colors.brand2} />
                    <Text style={s.useBtnText}>+1 seans</Text>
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
            <Empty
              icon="layers-outline"
              title={emptyTitle}
              text="Lazer, cilt bakımı gibi çok seanslı paketleri buradan takip edebilirsin."
            />
          ) : undefined
        }
      >
        <View style={s.searchWrap}>
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput
            style={s.searchInput}
            placeholder="Paket veya müşteri ara…"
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

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
          {FILTERS.map((f) => (
            <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
          ))}
        </ScrollView>
      </ListScreen>

      <View style={[s.bottomBar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <Button label="Yeni seans paketi" icon="add-circle-outline" onPress={() => setAddOpen(true)} />
      </View>

      <Sheet
        visible={addOpen}
        title="Yeni seans paketi"
        onClose={() => setAddOpen(false)}
        footer={
          <Button
            label="Paketi oluştur"
            onPress={() => void handleCreate()}
            loading={saving}
            disabled={!customerName.trim() || !customerPhone.trim() || !title.trim()}
          />
        }
      >
        <Button label="Rehberden seç" icon="book-outline" variant="secondary" small onPress={() => void handlePickContact()} />
        <Field
          label="Müşteri adı"
          value={customerName}
          onChangeText={setCustomerName}
          autoCapitalize="words"
          placeholder="Örn. Ayşe Yılmaz"
        />
        <PhoneField label="Telefon" value={customerPhone} onChangeText={setCustomerPhone} />

        {services.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <Text style={typography.label}>Hizmetten hızlı seç (isteğe bağlı)</Text>
            <View style={s.chipRow}>
              {services.slice(0, 8).map((sv) => (
                <Chip
                  key={sv.id}
                  label={sv.name}
                  selected={serviceId === sv.id}
                  onPress={() => {
                    if (serviceId === sv.id) {
                      setServiceId(null);
                    } else {
                      setServiceId(sv.id);
                      if (!title.trim()) setTitle(sv.name);
                    }
                  }}
                />
              ))}
            </View>
          </View>
        ) : null}

        <Field
          label="Paket adı"
          value={title}
          onChangeText={setTitle}
          placeholder="Örn. 8 Seans Lazer Epilasyon"
        />

        <View style={{ gap: spacing.xs }}>
          <Text style={typography.label}>Toplam seans sayısı</Text>
          <View style={s.chipRow}>
            {PACKAGE_SESSION_PRESETS.map((n) => (
              <Chip
                key={n}
                label={`${n} seans`}
                selected={totalSessions === String(n)}
                onPress={() => setTotalSessions(String(n))}
              />
            ))}
          </View>
          <Field
            label="Veya elle yaz"
            value={totalSessions}
            onChangeText={(v) => setTotalSessions(v.replace(/\D/g, '').slice(0, 3))}
            keyboardType="number-pad"
            placeholder="8"
          />
        </View>

        <View style={s.twoCol}>
          <View style={{ flex: 1 }}>
            <Field
              label="Toplam tutar (₺)"
              value={totalPrice}
              onChangeText={setTotalPrice}
              keyboardType="decimal-pad"
              placeholder="İsteğe bağlı"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="Ödenen (₺)"
              value={paidAmount}
              onChangeText={setPaidAmount}
              keyboardType="decimal-pad"
              placeholder="İsteğe bağlı"
            />
          </View>
        </View>

        <Field
          label="Not (isteğe bağlı)"
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={500}
          placeholder="Örn. bölge bilgisi, cihaz ayarı, taksit notu"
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
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  progressWrap: { gap: 6 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ratioText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  track: {
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  useBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.soft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  useBtnText: { fontSize: 13, fontWeight: '700', color: colors.brand2 },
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
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  twoCol: { flexDirection: 'row', gap: spacing.sm },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: colors.cream,
  },
}));
