import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import React, { useCallback, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';

import { StatsSkeleton } from '../../components/Skeleton';
import { Chip, Empty, ErrorView, Screen } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { openableWebUrl } from '../../core/config';
import { confirm, notify } from '../../core/dialog';
import {
  announcementAudienceLabel,
  announcementKindMeta,
  announcementProgressPercent,
  formatAnnouncementDate,
  isAnnouncementExpired,
  nextPendingRecipient,
  personalizeAnnouncementMessage,
} from '../../core/duyuru';
import { phoneText } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { toast } from '../../core/toast';
import { openWhatsapp } from '../../core/whatsapp';
import type {
  AnnouncementDetail,
  AnnouncementRecipient,
  AnnouncementRecipientStatus,
} from '../../models/types';
import * as ownerApi from '../../services/ownerService';

type RecFilter = 'PENDING' | 'SENT' | 'SKIPPED' | 'ALL';

/** Tek duyurunun detay, vitrin kontrolü ve tek dokunuş WhatsApp gönderim sırası ekranı. */
export function AnnouncementDetailScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { session } = useSession();
  const id = Number(route.params?.id);

  const [detail, setDetail] = useState<AnnouncementDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<RecFilter>('PENDING');
  const [includeLink, setIncludeLink] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toggling, setToggling] = useState(false);
  const [now] = useState(() => new Date());

  const load = useCallback(async () => {
    try {
      setError(null);
      const res = await ownerApi.getAnnouncementDetail(id);
      setDetail(res);
    } catch (e: any) {
      setError(e?.message ?? 'Duyuru yüklenemedi.');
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

  const updateRecipientLocal = (updated: AnnouncementRecipient) => {
    setDetail((prev) => {
      if (!prev) return prev;
      const recipients = prev.recipients.map((r) => (r.id === updated.id ? updated : r));
      let sent = 0;
      let skipped = 0;
      let pending = 0;
      for (const r of recipients) {
        if (r.status === 'SENT') sent += 1;
        else if (r.status === 'SKIPPED') skipped += 1;
        else pending += 1;
      }
      return {
        ...prev,
        recipients,
        summary: {
          ...prev.summary,
          sentCount: sent,
          skippedCount: skipped,
          pendingCount: pending,
          totalRecipients: recipients.length,
        },
      };
    });
  };

  const markStatus = async (recipient: AnnouncementRecipient, status: AnnouncementRecipientStatus) => {
    setBusyId(recipient.id);
    try {
      const updated = await ownerApi.updateAnnouncementRecipient(id, recipient.id, status);
      updateRecipientLocal(updated);
    } catch (e: any) {
      notify('Güncellenemedi', e?.message ?? 'Durum güncellenemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const sendToRecipient = async (recipient: AnnouncementRecipient) => {
    if (!detail) return;
    const text = personalizeAnnouncementMessage({
      title: detail.summary.title,
      message: detail.summary.message,
      customerName: recipient.customerName,
      businessName: session?.businessName,
      bookingUrl: openableWebUrl(detail.bookingUrl),
      includeLink,
    });
    setBusyId(recipient.id);
    try {
      await openWhatsapp(recipient.customerPhone, text);
      if (recipient.status !== 'SENT') {
        const updated = await ownerApi.updateAnnouncementRecipient(id, recipient.id, 'SENT');
        updateRecipientLocal(updated);
      }
    } catch (e: any) {
      notify('WhatsApp açılamadı', e?.message ?? 'WhatsApp başlatılamadı.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async () => {
    if (!detail) return;
    setToggling(true);
    try {
      const nextActive = !detail.summary.active;
      const updated = await ownerApi.updateAnnouncement(id, {
        active: nextActive,
        showOnShowcase: nextActive ? true : detail.summary.showOnShowcase,
      });
      setDetail((prev) => (prev ? { ...prev, summary: updated } : prev));
      toast(nextActive ? 'Vitrinde yeniden yayınlandı' : 'Vitrinden kaldırıldı');
    } catch (e: any) {
      notify('Güncellenemedi', e?.message ?? 'İşlem tamamlanamadı.');
    } finally {
      setToggling(false);
    }
  };

  const copyText = async () => {
    if (!detail) return;
    const text = personalizeAnnouncementMessage({
      title: detail.summary.title,
      message: detail.summary.message,
      businessName: session?.businessName,
      bookingUrl: openableWebUrl(detail.bookingUrl),
      includeLink,
    });
    await Clipboard.setStringAsync(text);
    toast('Duyuru metni kopyalandı');
  };

  const shareText = async () => {
    if (!detail) return;
    const text = personalizeAnnouncementMessage({
      title: detail.summary.title,
      message: detail.summary.message,
      businessName: session?.businessName,
      bookingUrl: openableWebUrl(detail.bookingUrl),
      includeLink,
    });
    await Share.share({ message: text }).catch(() => undefined);
  };

  const remove = async () => {
    const ok = await confirm(
      'Duyuru silinsin mi?',
      'Bu duyuru vitrinden ve geçmiş listesinden kalıcı olarak silinecek.',
      'Sil',
      true,
    );
    if (!ok) return;
    try {
      await ownerApi.deleteAnnouncement(id);
      toast('Duyuru silindi');
      nav.goBack();
    } catch (e: any) {
      notify('Silinemedi', e?.message ?? 'Duyuru silinemedi.');
    }
  };

  if (loading && !detail) {
    return (
      <Screen>
        <StatsSkeleton />
      </Screen>
    );
  }

  if (error && !detail) {
    return (
      <Screen>
        <ErrorView message={error} onRetry={load} />
      </Screen>
    );
  }

  if (!detail) return null;

  const { summary, recipients } = detail;
  const meta = announcementKindMeta(summary.kind);
  const expired = isAnnouncementExpired(summary.expiresAt, now);
  const liveOnShowcase = summary.active && summary.showOnShowcase && !expired;
  const nextRec = nextPendingRecipient(recipients);
  const pct = announcementProgressPercent(
    summary.sentCount,
    summary.skippedCount,
    summary.totalRecipients,
  );
  const shown =
    filter === 'ALL' ? recipients : recipients.filter((r) => r.status === filter);

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load();
      }}
    >
      {/* Duyuru Özet Kartı */}
      <View style={s.card}>
        <View style={s.cardTop}>
          <View style={s.kindPill}>
            <Ionicons name={meta.icon} size={13} color={colors.brand2} />
            <Text style={s.kindText}>{meta.label}</Text>
          </View>
          <View style={[s.statusPill, liveOnShowcase ? s.statusLive : s.statusMuted]}>
            <Text style={[s.statusText, { color: liveOnShowcase ? colors.done : colors.muted }]}>
              {liveOnShowcase
                ? 'Vitrinde yayında'
                : expired
                  ? 'Süresi doldu'
                  : !summary.active
                    ? 'Yayından kaldırıldı'
                    : 'Yalnız mesaj'}
            </Text>
          </View>
        </View>

        <Text style={typography.title}>{summary.title}</Text>
        <Text style={[typography.body, { lineHeight: 21 }]}>{summary.message}</Text>

        <Text style={typography.caption}>
          {announcementAudienceLabel(summary.audience)} · {formatAnnouncementDate(summary.createdAt)}
          {summary.expiresAt ? ` · Son gün ${formatAnnouncementDate(summary.expiresAt)}` : ''}
        </Text>

        <View style={s.quickActions}>
          <Pressable
            accessibilityRole="button"
            disabled={toggling}
            onPress={toggleActive}
            style={({ pressed }) => [s.actBtn, pressed && { opacity: 0.75 }]}
          >
            <Ionicons
              name={summary.active ? 'eye-off-outline' : 'eye-outline'}
              size={16}
              color={colors.ink}
            />
            <Text style={s.actText}>{summary.active ? 'Vitrinden kaldır' : 'Vitrinde aç'}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={copyText}
            style={({ pressed }) => [s.actBtn, pressed && { opacity: 0.75 }]}
          >
            <Ionicons name="copy-outline" size={16} color={colors.ink} />
            <Text style={s.actText}>Kopyala</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={shareText}
            style={({ pressed }) => [s.actBtn, pressed && { opacity: 0.75 }]}
          >
            <Ionicons name="share-social-outline" size={16} color={colors.ink} />
            <Text style={s.actText}>Paylaş</Text>
          </Pressable>
        </View>
      </View>

      {/* WhatsApp Gönderim Sırası */}
      {recipients.length > 0 ? (
        <>
          <View style={s.queueHero}>
            <View style={s.queueHead}>
              <Text style={s.queueEyebrow}>WHATSAPP GÖNDERİM SIRASI</Text>
              <Text style={s.queueCount}>
                {summary.sentCount} gönderildi · {summary.pendingCount} kaldı
              </Text>
            </View>

            <View style={s.queueTrack}>
              <View style={[s.queueFill, { width: `${pct}%` }]} />
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => setIncludeLink((v) => !v)}
              style={s.linkToggle}
            >
              <Ionicons
                name={includeLink ? 'checkbox' : 'square-outline'}
                size={18}
                color="#ECBC9F"
              />
              <Text style={s.linkToggleText}>Mesajın sonuna online randevu linkimi ekle</Text>
            </Pressable>

            {nextRec ? (
              <Pressable
                accessibilityRole="button"
                disabled={busyId === nextRec.id}
                onPress={() => sendToRecipient(nextRec)}
                style={({ pressed }) => [s.waMainBtn, pressed && { opacity: 0.85 }]}
              >
                <Ionicons name="logo-whatsapp" size={20} color="#241915" />
                <Text style={s.waMainBtnText}>
                  Sıradakine gönder: {nextRec.customerName}
                </Text>
              </Pressable>
            ) : (
              <View style={s.allDoneBox}>
                <Ionicons name="checkmark-circle" size={18} color="#C3D19A" />
                <Text style={s.allDoneText}>Listedeki tüm müşteriler tamamlandı!</Text>
              </View>
            )}
          </View>

          <View style={s.filterRow}>
            <Chip
              label={`Bekleyen (${summary.pendingCount})`}
              selected={filter === 'PENDING'}
              onPress={() => setFilter('PENDING')}
            />
            <Chip
              label={`Gönderilen (${summary.sentCount})`}
              selected={filter === 'SENT'}
              onPress={() => setFilter('SENT')}
            />
            {summary.skippedCount > 0 ? (
              <Chip
                label={`Atlanan (${summary.skippedCount})`}
                selected={filter === 'SKIPPED'}
                onPress={() => setFilter('SKIPPED')}
              />
            ) : null}
            <Chip
              label={`Tümü (${summary.totalRecipients})`}
              selected={filter === 'ALL'}
              onPress={() => setFilter('ALL')}
            />
          </View>

          {shown.length === 0 ? (
            <Empty
              icon="checkmark-done-outline"
              title="Bu listede kişi yok"
              text="Diğer sekmelerden gönderilen veya atlanan müşterileri görebilirsin."
            />
          ) : (
            <View style={s.recList}>
              {shown.map((rec) => {
                const isBusy = busyId === rec.id;
                return (
                  <View key={rec.id} style={s.recRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={typography.subtitle}>{rec.customerName}</Text>
                      <Text style={typography.caption}>{phoneText(rec.customerPhone)}</Text>
                    </View>

                    {rec.status === 'PENDING' ? (
                      <View style={s.recBtns}>
                        <Pressable
                          accessibilityRole="button"
                          disabled={isBusy}
                          onPress={() => markStatus(rec, 'SKIPPED')}
                          style={({ pressed }) => [s.skipBtn, pressed && { opacity: 0.7 }]}
                        >
                          <Text style={s.skipBtnText}>Atla</Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          disabled={isBusy}
                          onPress={() => sendToRecipient(rec)}
                          style={({ pressed }) => [s.sendBtn, pressed && { opacity: 0.8 }]}
                        >
                          <Ionicons name="logo-whatsapp" size={15} color={colors.onBrand} />
                          <Text style={s.sendBtnText}>Gönder</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        disabled={isBusy}
                        onPress={() => markStatus(rec, 'PENDING')}
                        style={s.doneTag}
                      >
                        <Ionicons
                          name={rec.status === 'SENT' ? 'checkmark-circle' : 'remove-circle-outline'}
                          size={15}
                          color={rec.status === 'SENT' ? colors.done : colors.muted}
                        />
                        <Text
                          style={[
                            s.doneTagText,
                            { color: rec.status === 'SENT' ? colors.done : colors.muted },
                          ]}
                        >
                          {rec.status === 'SENT' ? 'Gönderildi' : 'Atlandı'}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={remove}
        style={({ pressed }) => [s.deleteBtn, pressed && { opacity: 0.7 }]}
      >
        <Ionicons name="trash-outline" size={16} color={colors.danger} />
        <Text style={[s.deleteText, { color: colors.danger }]}>Duyuruyu sil</Text>
      </Pressable>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  kindPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
  },
  kindText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand2,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  statusLive: {
    backgroundColor: colors.doneSoft,
  },
  statusMuted: {
    backgroundColor: colors.soft,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 4,
  },
  actBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
  },
  actText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.ink,
  },
  queueHero: {
    backgroundColor: '#241915',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(236, 188, 159, 0.22)',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  queueHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  queueEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: '#ECBC9F',
  },
  queueCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FBF3EE',
  },
  queueTrack: {
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 244, 235, 0.16)',
    overflow: 'hidden',
  },
  queueFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: '#ECBC9F',
  },
  linkToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  linkToggleText: {
    fontSize: 12,
    color: 'rgba(251, 243, 238, 0.85)',
  },
  waMainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ECBC9F',
    borderRadius: radius.pill,
    paddingVertical: 13,
    paddingHorizontal: spacing.md,
    marginTop: 2,
  },
  waMainBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#241915',
  },
  allDoneBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: 'rgba(195, 209, 154, 0.14)',
  },
  allDoneText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#C3D19A',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  recList: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  recBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  skipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
  },
  skipBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.green,
  },
  sendBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onBrand,
  },
  doneTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  doneTagText: {
    fontSize: 12,
    fontWeight: '600',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '600',
  },
}));
