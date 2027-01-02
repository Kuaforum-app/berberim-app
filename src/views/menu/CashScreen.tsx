import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { StatsSkeleton } from '../../components/Skeleton';
import { Button, Chip, Empty, ErrorView, Field, Screen, Sheet } from '../../components/ui';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { confirm, notify } from '../../core/dialog';
import { money } from '../../core/format';
import {
  CASH_PERIODS,
  PAYMENT_METHODS,
  cashCategoryInfo,
  cashPeriodRange,
  categoriesForType,
  expenseSharePercent,
  formatCashDate,
  parseCashAmount,
  paymentMethodLabel,
  signedMoneyText,
  toIsoDate,
  type CashPeriodKey,
} from '../../core/kasa';
import { radius, spacing } from '../../core/theme';
import { toast } from '../../core/toast';
import type {
  CashCategory,
  CashEntry,
  CashEntryType,
  CashPaymentMethod,
  CashSummary,
} from '../../models/types';
import * as ownerApi from '../../services/ownerService';

type LedgerFilter = 'ALL' | 'INCOME' | 'EXPENSE';

const LEDGER_FILTERS: { key: LedgerFilter; label: string }[] = [
  { key: 'ALL', label: 'Tümü' },
  { key: 'INCOME', label: 'Gelirler' },
  { key: 'EXPENSE', label: 'Giderler' },
];

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** İşletme sahibine özel Kasa / Gelir-Gider ekranı. */
export function CashScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();

  const [period, setPeriod] = useState<CashPeriodKey>('month');
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('ALL');
  const [data, setData] = useState<CashSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ekleme / düzenleme alt sayfası
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<CashEntry | null>(null);
  const [entryType, setEntryType] = useState<CashEntryType>('EXPENSE');
  const [category, setCategory] = useState<CashCategory>('SUPPLIES');
  const [paymentMethod, setPaymentMethod] = useState<CashPaymentMethod>('CASH');
  const [amountText, setAmountText] = useState('');
  const [todayIso] = useState(() => toIsoDate(new Date()));
  const [yestIso] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return toIsoDate(d);
  });
  const [entryDate, setEntryDate] = useState(todayIso);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const range = cashPeriodRange(period);
      const summary = await ownerApi.getCashSummary(range);
      setData(summary);
    } catch (e: any) {
      setError(e?.message ?? 'Kasa bilgileri yüklenemedi.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openCreate = (type: CashEntryType) => {
    setEditing(null);
    setEntryType(type);
    setCategory(type === 'INCOME' ? 'PRODUCT_SALE' : 'SUPPLIES');
    setPaymentMethod('CASH');
    setAmountText('');
    setEntryDate(toIsoDate(new Date()));
    setDescription('');
    setSheetOpen(true);
  };

  const openEdit = (entry: CashEntry) => {
    setEditing(entry);
    setEntryType(entry.entryType);
    setCategory(entry.category);
    setPaymentMethod(entry.paymentMethod);
    setAmountText(String(entry.amount));
    setEntryDate(entry.entryDate);
    setDescription(entry.description ?? '');
    setSheetOpen(true);
  };

  const switchType = (next: CashEntryType) => {
    setEntryType(next);
    const cats = categoriesForType(next);
    if (!cats.some((c) => c.key === category)) {
      setCategory(cats[0].key);
    }
  };

  const setRelativeDay = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    setEntryDate(toIsoDate(d));
  };

  const save = async () => {
    const amount = parseCashAmount(amountText);
    if (amount == null) {
      notify('Geçersiz tutar', 'Lütfen sıfırdan büyük geçerli bir tutar yaz.');
      return;
    }
    setSaving(true);
    try {
      const desc = description.trim() || null;
      if (editing) {
        await ownerApi.updateCashEntry(editing.id, {
          entryType,
          category,
          paymentMethod,
          amount,
          entryDate,
          description: desc ?? '',
        });
        toast('Hareket güncellendi');
      } else {
        await ownerApi.createCashEntry({
          entryType,
          category,
          paymentMethod,
          amount,
          entryDate,
          description: desc,
        });
        toast(entryType === 'INCOME' ? 'Gelir eklendi' : 'Gider eklendi');
      }
      setSheetOpen(false);
      await load();
    } catch (e: any) {
      notify('Kaydedilemedi', e?.message ?? 'İşlem tamamlanamadı.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    const ok = await confirm('Hareketi sil?', 'Bu kasa kaydı kalıcı olarak silinecek.', 'Sil', true);
    if (!ok) return;
    setSaving(true);
    try {
      await ownerApi.deleteCashEntry(editing.id);
      setSheetOpen(false);
      toast('Hareket silindi');
      await load();
    } catch (e: any) {
      notify('Silinemedi', e?.message ?? 'İşlem tamamlanamadı.');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) return <StatsSkeleton />;
  if (error && !data) return <ErrorView message={error} onRetry={load} />;
  if (!data) return null;

  const filteredEntries =
    ledgerFilter === 'ALL' ? data.entries : data.entries.filter((e) => e.entryType === ledgerFilter);

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load();
      }}
    >
      {/* Dönem seçici */}
      <View style={s.periodRow}>
        {CASH_PERIODS.map((p) => {
          const on = period === p.key;
          return (
            <Pressable
              key={p.key}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setPeriod(p.key)}
              style={({ pressed }) => [s.periodBtn, on && s.periodBtnActive, pressed && { opacity: 0.75 }]}
            >
              <Text style={[s.periodText, on && s.periodTextActive]}>{p.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Koyu Espresso Net Kasa Hero Kartı */}
      <View style={s.hero}>
        <Text style={s.heroLabel}>NET KASA</Text>
        <Text style={[s.heroAmount, data.netCash < 0 && s.heroAmountNeg]}>
          {signedMoneyText(data.netCash, 'NET')}
        </Text>

        <View style={s.heroGrid}>
          <View style={s.heroStat}>
            <Text style={s.heroStatLbl}>Randevu ({data.completedAppointmentCount})</Text>
            <Text style={s.heroStatVal}>{money(data.appointmentIncome)}</Text>
          </View>
          <View style={s.heroDivider} />
          <View style={s.heroStat}>
            <Text style={s.heroStatLbl}>Ek Gelir</Text>
            <Text style={[s.heroStatVal, { color: '#C3D19A' }]}>+{money(data.manualIncome)}</Text>
          </View>
          <View style={s.heroDivider} />
          <View style={s.heroStat}>
            <Text style={s.heroStatLbl}>Gider</Text>
            <Text style={[s.heroStatVal, { color: '#FF9A8A' }]}>−{money(data.totalExpense)}</Text>
          </View>
        </View>

        {data.pendingPackageReceivable > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => nav.navigate('SessionPackages')}
            style={({ pressed }) => [s.receivablePill, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="layers-outline" size={14} color="#ECBC9F" />
            <Text style={s.receivableText}>
              Seans paketi alacağı: {money(data.pendingPackageReceivable)} ({data.pendingPackageCount} paket)
            </Text>
            <Ionicons name="chevron-forward" size={14} color="#ECBC9F" />
          </Pressable>
        ) : null}
      </View>

      {/* Hızlı Ekleme Düğmeleri */}
      <View style={s.quickRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => openCreate('INCOME')}
          style={({ pressed }) => [s.quickBtn, s.quickBtnIncome, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name="add-circle-outline" size={20} color={colors.done} />
          <Text style={[s.quickBtnText, { color: colors.done }]}>Gelir ekle</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => openCreate('EXPENSE')}
          style={({ pressed }) => [s.quickBtn, s.quickBtnExpense, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name="remove-circle-outline" size={20} color={colors.danger} />
          <Text style={[s.quickBtnText, { color: colors.danger }]}>Gider ekle</Text>
        </Pressable>
      </View>

      {/* Gider Kategori Dağılımı */}
      {data.expenseByCategory.length > 0 ? (
        <View style={s.card}>
          <Text style={[typography.subtitle, { marginBottom: spacing.sm }]}>Gider dağılımı</Text>
          <View style={{ gap: spacing.sm }}>
            {data.expenseByCategory.map((item) => {
              const info = cashCategoryInfo(item.category);
              const pct = expenseSharePercent(item.total, data.totalExpense);
              return (
                <View key={item.category} style={{ gap: 4 }}>
                  <View style={s.spreadRow}>
                    <View style={s.catLeft}>
                      <Ionicons name={info.icon as IconName} size={15} color={colors.brand2} />
                      <Text style={typography.body}>{info.label}</Text>
                      <Text style={typography.caption}>%{pct}</Text>
                    </View>
                    <Text style={[typography.subtitle, { fontVariant: ['tabular-nums'] }]}>
                      {money(item.total)}
                    </Text>
                  </View>
                  <View style={s.barTrack}>
                    <View style={[s.barFill, { width: `${Math.max(4, pct)}%` }]} />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Ödeme Yöntemi Özeti (manuel hareket varsa) */}
      {data.entries.length > 0 ? (
        <View style={s.methodGrid}>
          {data.byPaymentMethod.map((m) => (
            <View key={m.paymentMethod} style={s.methodCard}>
              <Text style={typography.caption}>{paymentMethodLabel(m.paymentMethod)}</Text>
              <Text
                style={[
                  typography.subtitle,
                  {
                    marginTop: 2,
                    fontVariant: ['tabular-nums'],
                    color: m.net > 0 ? colors.done : m.net < 0 ? colors.danger : colors.ink,
                  },
                ]}
                numberOfLines={1}
              >
                {signedMoneyText(m.net, 'NET')}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Kasa Hareketleri Listesi */}
      <View style={s.ledgerHead}>
        <Text style={typography.subtitle}>Kasa hareketleri ({filteredEntries.length})</Text>
        <View style={s.filterPills}>
          {LEDGER_FILTERS.map((f) => {
            const on = ledgerFilter === f.key;
            return (
              <Pressable
                key={f.key}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setLedgerFilter(f.key)}
                style={[s.filterPill, on && s.filterPillActive]}
              >
                <Text style={[s.filterPillText, on && s.filterPillTextActive]}>{f.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {filteredEntries.length === 0 ? (
        <Empty
          icon="wallet-outline"
          title="Bu dönemde manuel hareket yok"
          text="Kira, malzeme, fatura ya da ürün satışlarını ekleyerek net kasanı anlık takip et."
        />
      ) : (
        <View style={s.listCard}>
          {filteredEntries.map((entry, idx) => {
            const info = cashCategoryInfo(entry.category);
            const isIncome = entry.entryType === 'INCOME';
            return (
              <View key={entry.id}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openEdit(entry)}
                  style={({ pressed }) => [s.entryRow, pressed && { backgroundColor: colors.neutralSoft }]}
                >
                  <View
                    style={[
                      s.entryIcon,
                      { backgroundColor: isIncome ? colors.doneSoft : colors.dangerSoft },
                    ]}
                  >
                    <Ionicons
                      name={info.icon as IconName}
                      size={18}
                      color={isIncome ? colors.done : colors.danger}
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={typography.subtitle} numberOfLines={1}>
                      {entry.description || info.label}
                    </Text>
                    <Text style={typography.caption} numberOfLines={1}>
                      {entry.description ? `${info.label} · ` : ''}
                      {formatCashDate(entry.entryDate)} · {paymentMethodLabel(entry.paymentMethod)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      s.entryAmount,
                      { color: isIncome ? colors.done : colors.danger },
                    ]}
                  >
                    {signedMoneyText(entry.amount, entry.entryType)}
                  </Text>
                </Pressable>
                {idx < filteredEntries.length - 1 ? <View style={s.rowDivider} /> : null}
              </View>
            );
          })}
        </View>
      )}

      {/* Ekleme / Düzenleme Alt Sayfası */}
      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Hareketi düzenle' : entryType === 'INCOME' ? 'Gelir ekle' : 'Gider ekle'}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}>
          {/* Tür seçimi */}
          <View style={s.typeToggle}>
            <Pressable
              accessibilityRole="button"
              onPress={() => switchType('INCOME')}
              style={[s.typeBtn, entryType === 'INCOME' && s.typeBtnIncome]}
            >
              <Text style={[s.typeBtnText, entryType === 'INCOME' && { color: colors.done }]}>Gelir</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => switchType('EXPENSE')}
              style={[s.typeBtn, entryType === 'EXPENSE' && s.typeBtnExpense]}
            >
              <Text style={[s.typeBtnText, entryType === 'EXPENSE' && { color: colors.danger }]}>Gider</Text>
            </Pressable>
          </View>

          <Field
            label="Tutar (₺)"
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="decimal-pad"
            placeholder="Örn. 850"
          />

          <View style={{ gap: spacing.xs }}>
            <Text style={typography.caption}>Kategori</Text>
            <View style={s.chipWrap}>
              {categoriesForType(entryType).map((c) => (
                <Chip
                  key={c.key}
                  label={c.label}
                  selected={category === c.key}
                  onPress={() => setCategory(c.key)}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: spacing.xs }}>
            <Text style={typography.caption}>Ödeme yöntemi</Text>
            <View style={s.chipWrap}>
              {PAYMENT_METHODS.map((m) => (
                <Chip
                  key={m.key}
                  label={m.label}
                  selected={paymentMethod === m.key}
                  onPress={() => setPaymentMethod(m.key)}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: spacing.xs }}>
            <Text style={typography.caption}>Tarih ({formatCashDate(entryDate)} · {entryDate})</Text>
            <View style={s.chipWrap}>
              <Chip label="Bugün" selected={entryDate === todayIso} onPress={() => setRelativeDay(0)} />
              <Chip label="Dün" selected={entryDate === yestIso} onPress={() => setRelativeDay(1)} />
              <Chip label="2 gün önce" selected={false} onPress={() => setRelativeDay(2)} />
            </View>
          </View>

          <Field
            label="Açıklama (isteğe bağlı)"
            value={description}
            onChangeText={setDescription}
            placeholder={entryType === 'INCOME' ? 'Örn. Şampuan satışı' : 'Örn. Boya siparişi, kira'}
            maxLength={240}
          />

          <Button
            label={editing ? 'Değişiklikleri kaydet' : 'Kaydet'}
            loading={saving}
            onPress={save}
          />

          {editing ? (
            <Button
              label="Hareketi sil"
              variant="danger"
              disabled={saving}
              onPress={remove}
            />
          ) : null}
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  periodRow: {
    flexDirection: 'row',
    backgroundColor: colors.soft,
    borderRadius: radius.pill,
    padding: 3,
    gap: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  periodBtnActive: {
    backgroundColor: colors.green,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
  },
  periodTextActive: {
    color: colors.onBrand,
  },
  hero: {
    backgroundColor: '#241915',
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(236, 188, 159, 0.22)',
    gap: spacing.sm,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#ECBC9F',
  },
  heroAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FBF3EE',
    fontVariant: ['tabular-nums'],
  },
  heroAmountNeg: {
    color: '#FF9A8A',
  },
  heroGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(236, 188, 159, 0.16)',
  },
  heroStat: {
    flex: 1,
    gap: 2,
  },
  heroDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(236, 188, 159, 0.16)',
    marginHorizontal: spacing.sm,
  },
  heroStatLbl: {
    fontSize: 11,
    color: '#BFA99E',
    fontWeight: '600',
  },
  heroStatVal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FBF3EE',
    fontVariant: ['tabular-nums'],
  },
  receivablePill: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    backgroundColor: 'rgba(236, 188, 159, 0.12)',
  },
  receivableText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#ECBC9F',
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  quickBtnIncome: {
    backgroundColor: colors.doneSoft,
    borderColor: colors.border,
  },
  quickBtnExpense: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.border,
  },
  quickBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  spreadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  barTrack: {
    height: 6,
    borderRadius: 99,
    backgroundColor: colors.soft,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: colors.brand2,
  },
  methodGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  methodCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  ledgerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  filterPills: {
    flexDirection: 'row',
    gap: 4,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
  },
  filterPillTextActive: {
    color: colors.onBrand,
  },
  listCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  entryIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryAmount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  rowDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 62,
  },
  typeToggle: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radius.md,
    alignItems: 'center',
    backgroundColor: colors.soft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeBtnIncome: {
    backgroundColor: colors.doneSoft,
    borderColor: colors.done,
  },
  typeBtnExpense: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
  },
  typeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.muted,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
}));
