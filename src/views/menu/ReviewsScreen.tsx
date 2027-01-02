import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { StatsSkeleton } from '../../components/Skeleton';
import { Button, Chip, Empty, ErrorView, Field, Screen, Sheet } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import {
  distributionPercent,
  filterReviews,
  formatRating,
  formatReviewDate,
  normalizeReply,
  reviewCounts,
  type ReviewFilter,
} from '../../core/degerlendirme';
import { confirm, notify } from '../../core/dialog';
import { radius, spacing } from '../../core/theme';
import { toast } from '../../core/toast';
import type { BusinessReviews, ReviewItem } from '../../models/types';
import * as ownerApi from '../../services/ownerService';
import * as panelApi from '../../services/panelService';

const STAR_COLOR = '#D9822B';

/** Doğrulanmış müşteri değerlendirmeleri: özet puan, yıldız dağılımı ve sahip yanıt akışı. */
export function ReviewsScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const { isOwner } = useSession();

  const [data, setData] = useState<BusinessReviews | null>(null);
  const [filter, setFilter] = useState<ReviewFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now] = useState(() => new Date());

  const [replying, setReplying] = useState<ReviewItem | null>(null);
  const [replyText, setReplyText] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const res = await panelApi.getReviews();
      setData(res);
    } catch (e: any) {
      setError(e?.message ?? 'Değerlendirmeler yüklenemedi.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openReply = (item: ReviewItem) => {
    setReplying(item);
    setReplyText(item.ownerReply ?? '');
  };

  const applyUpdated = (updated: ReviewItem) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            reviews: prev.reviews.map((r) => (r.id === updated.id ? updated : r)),
          }
        : prev,
    );
  };

  const saveReply = async () => {
    if (!replying) return;
    const cleaned = normalizeReply(replyText);
    if (!cleaned) {
      notify('Eksik bilgi', 'Lütfen müşterine göstermek istediğin kısa yanıtı yaz.');
      return;
    }
    setSaving(true);
    try {
      const updated = await ownerApi.replyReview(replying.id, cleaned);
      applyUpdated(updated);
      setReplying(null);
      toast(replying.ownerReply ? 'Yanıt güncellendi' : 'Yanıt yayınlandı');
    } catch (e: any) {
      notify('Kaydedilemedi', e?.message ?? 'Yanıt kaydedilirken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const clearReply = async () => {
    if (!replying) return;
    const ok = await confirm('Yanıt kaldırılsın mı?', 'Müşterinin değerlendirmesindeki işletme yanıtı silinecek.', 'Kaldır');
    if (!ok) return;
    setSaving(true);
    try {
      const updated = await ownerApi.replyReview(replying.id, null);
      applyUpdated(updated);
      setReplying(null);
      toast('Yanıt kaldırıldı');
    } catch (e: any) {
      notify('Kaldırılamadı', e?.message ?? 'Yanıt silinirken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <Screen>
        <StatsSkeleton />
      </Screen>
    );
  }

  if (error && !data) {
    return (
      <Screen>
        <ErrorView message={error} onRetry={load} />
      </Screen>
    );
  }

  const allReviews = data?.reviews ?? [];
  const counts = reviewCounts(allReviews);
  const shown = filterReviews(allReviews, filter);
  const totalCount = data?.reviewCount ?? 0;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load();
      }}
    >
      {/* Özet Puan Kartı */}
      <View style={s.hero}>
        <View style={s.heroLeft}>
          <Text style={s.heroEyebrow}>DOĞRULANMIŞ PUAN</Text>
          <Text style={s.heroScore}>{formatRating(data?.averageRating)}</Text>
          <View style={s.heroStars}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Ionicons
                key={n}
                name={n <= Math.round(data?.averageRating ?? 0) ? 'star' : 'star-outline'}
                size={15}
                color={n <= Math.round(data?.averageRating ?? 0) ? STAR_COLOR : 'rgba(255,244,235,0.3)'}
              />
            ))}
          </View>
          <Text style={s.heroSub}>
            {totalCount > 0 ? `${totalCount} değerlendirme` : 'Henüz puan yok'}
          </Text>
        </View>

        <View style={s.heroBars}>
          {[5, 4, 3, 2, 1].map((star) => {
            const count = data?.distribution?.[star - 1] ?? 0;
            const pct = distributionPercent(count, totalCount);
            return (
              <View key={star} style={s.barRow}>
                <Text style={s.barLabel}>{star} ★</Text>
                <View style={s.barTrack}>
                  <View style={[s.barFill, { width: `${pct}%` }]} />
                </View>
                <Text style={s.barCount}>{count}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {totalCount === 0 ? (
        <Empty
          icon="star-outline"
          title="Henüz değerlendirme yok"
          text="Tamamlanan randevulardan sonra müşterilerin takip sayfasından yıldız ve yorum bırakabilir."
        />
      ) : (
        <>
          <View style={s.filterRow}>
            <Chip
              label={`Tümü (${counts.all})`}
              selected={filter === 'ALL'}
              onPress={() => setFilter('ALL')}
            />
            <Chip
              label={`Yanıtsız (${counts.unreplied})`}
              selected={filter === 'UNREPLIED'}
              onPress={() => setFilter('UNREPLIED')}
            />
            {counts.low > 0 ? (
              <Chip
                label={`3★ ve altı (${counts.low})`}
                selected={filter === 'LOW'}
                onPress={() => setFilter('LOW')}
              />
            ) : null}
          </View>

          {shown.length === 0 ? (
            <Empty
              icon="checkmark-done-outline"
              title="Bu filtrede yorum yok"
              text={
                filter === 'UNREPLIED'
                  ? 'Tüm müşteri değerlendirmelerini yanıtladın.'
                  : 'Seçili filtreye uyan değerlendirme bulunamadı.'
              }
            />
          ) : (
            <View style={s.list}>
              {shown.map((item) => (
                <View key={item.id} style={s.card}>
                  <View style={s.cardHead}>
                    <View style={{ flex: 1 }}>
                      <Text style={typography.subtitle}>{item.customerDisplayName}</Text>
                      <Text style={typography.caption} numberOfLines={2}>
                        {[item.serviceSummary, item.staffName, formatReviewDate(item.createdAt, now)]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                    </View>
                    <View style={s.starsRow} accessibilityLabel={`5 üzerinden ${item.rating} yıldız`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Ionicons
                          key={n}
                          name={n <= item.rating ? 'star' : 'star-outline'}
                          size={14}
                          color={n <= item.rating ? STAR_COLOR : colors.border}
                        />
                      ))}
                    </View>
                  </View>

                  {item.comment ? <Text style={[typography.body, s.comment]}>{item.comment}</Text> : null}

                  {item.ownerReply ? (
                    <View style={s.replyBox}>
                      <View style={s.replyHead}>
                        <Ionicons name="return-down-forward-outline" size={14} color={colors.brand2} />
                        <Text style={s.replyLabel}>İşletme yanıtı</Text>
                      </View>
                      <Text style={[typography.body, s.replyText]}>{item.ownerReply}</Text>
                    </View>
                  ) : null}

                  {isOwner ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => openReply(item)}
                      style={({ pressed }) => [s.replyBtn, pressed && { opacity: 0.7 }]}
                    >
                      <Ionicons
                        name={item.ownerReply ? 'create-outline' : 'chatbubble-ellipses-outline'}
                        size={15}
                        color={colors.green}
                      />
                      <Text style={s.replyBtnText}>
                        {item.ownerReply ? 'Yanıtı düzenle' : 'Yanıtla'}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </>
      )}

      <Sheet
        visible={!!replying}
        title={replying?.ownerReply ? 'Yanıtı düzenle' : 'Değerlendirmeyi yanıtla'}
        onClose={() => !saving && setReplying(null)}
      >
        {replying ? (
          <View style={{ gap: spacing.md }}>
            <View style={s.sheetQuote}>
              <View style={s.sheetQuoteTop}>
                <Text style={typography.subtitle}>{replying.customerDisplayName}</Text>
                <Text style={s.sheetQuoteStars}>{'★'.repeat(replying.rating)}</Text>
              </View>
              {replying.comment ? (
                <Text style={typography.caption} numberOfLines={4}>
                  {replying.comment}
                </Text>
              ) : null}
            </View>

            <Field
              label="İşletme yanıtın"
              value={replyText}
              onChangeText={setReplyText}
              placeholder="Örn: Çok teşekkür ederiz, yine bekleriz!"
              multiline
              maxLength={500}
              style={{ minHeight: 92, textAlignVertical: 'top' }}
            />

            <Button
              label={replying.ownerReply ? 'Yanıtı güncelle' : 'Yanıtı yayınla'}
              loading={saving}
              onPress={saveReply}
            />

            {replying.ownerReply ? (
              <Button
                label="Yanıtı kaldır"
                variant="danger"
                disabled={saving}
                onPress={clearReply}
              />
            ) : null}
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    backgroundColor: '#241915',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(236, 188, 159, 0.22)',
    padding: spacing.lg,
  },
  heroLeft: {
    alignItems: 'flex-start',
    gap: 4,
    minWidth: 102,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: '#ECBC9F',
  },
  heroScore: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FBF3EE',
    lineHeight: 40,
  },
  heroStars: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 2,
  },
  heroSub: {
    fontSize: 12,
    color: 'rgba(255,244,235,0.74)',
    marginTop: 2,
  },
  heroBars: {
    flex: 1,
    gap: 5,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  barLabel: {
    width: 24,
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,244,235,0.78)',
  },
  barTrack: {
    flex: 1,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,244,235,0.16)',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: STAR_COLOR,
  },
  barCount: {
    width: 20,
    textAlign: 'right',
    fontSize: 11,
    color: 'rgba(255,244,235,0.7)',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
    paddingTop: 2,
  },
  comment: {
    lineHeight: 20,
  },
  replyBox: {
    backgroundColor: colors.soft,
    borderRadius: radius.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.brand2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 4,
  },
  replyHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  replyLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand2,
  },
  replyText: {
    fontSize: 13,
    lineHeight: 19,
  },
  replyBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 2,
    minHeight: 36,
  },
  replyBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.green,
  },
  sheetQuote: {
    backgroundColor: colors.soft,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  sheetQuoteTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sheetQuoteStars: {
    fontSize: 13,
    color: STAR_COLOR,
  },
}));
