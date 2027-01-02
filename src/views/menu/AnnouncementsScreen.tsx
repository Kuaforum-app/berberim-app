import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { StatsSkeleton } from '../../components/Skeleton';
import { Button, Chip, Empty, ErrorView, Field, Screen, Sheet } from '../../components/ui';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { notify } from '../../core/dialog';
import {
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_KINDS,
  ANNOUNCEMENT_TEMPLATES,
  EXPIRY_OPTIONS,
  announcementAudienceLabel,
  announcementKindMeta,
  announcementProgressPercent,
  formatAnnouncementDate,
  isAnnouncementExpired,
} from '../../core/duyuru';
import { radius, spacing } from '../../core/theme';
import { toast } from '../../core/toast';
import type {
  Announcement,
  AnnouncementAudience,
  AnnouncementKind,
  AudiencePreview,
} from '../../models/types';
import * as ownerApi from '../../services/ownerService';

/** İşletme sahibine özel Toplu Duyuru & Müşteri Bildirimleri ekranı (V34). */
export function AnnouncementsScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();

  const [items, setItems] = useState<Announcement[]>([]);
  const [preview, setPreview] = useState<AudiencePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now] = useState(() => new Date());

  // Yeni duyuru alt sayfası
  const [sheetOpen, setSheetOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [kind, setKind] = useState<AnnouncementKind>('GENERAL');
  const [audience, setAudience] = useState<AnnouncementAudience>('ALL');
  const [showOnShowcase, setShowOnShowcase] = useState(true);
  const [expiresInDays, setExpiresInDays] = useState<number | null>(7);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [list, aud] = await Promise.all([
        ownerApi.getAnnouncements(),
        ownerApi.getAnnouncementAudiencePreview(),
      ]);
      setItems(list);
      setPreview(aud);
    } catch (e: any) {
      setError(e?.message ?? 'Duyurular yüklenemedi.');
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

  const openCreate = () => {
    setTitle('');
    setMessage('');
    setKind('GENERAL');
    setAudience('ALL');
    setShowOnShowcase(true);
    setExpiresInDays(7);
    setSheetOpen(true);
  };

  const applyTemplate = (tplKey: string) => {
    const tpl = ANNOUNCEMENT_TEMPLATES.find((t) => t.key === tplKey);
    if (!tpl) return;
    setKind(tpl.kind);
    setTitle(tpl.title);
    setMessage(tpl.message);
    setExpiresInDays(tpl.expiresInDays);
  };

  const audienceCount = (aud: AnnouncementAudience): number | null => {
    if (!preview || aud === 'SHOWCASE_ONLY') return null;
    if (aud === 'ALL') return preview.all;
    if (aud === 'UPCOMING') return preview.upcoming;
    if (aud === 'OVERDUE') return preview.overdue;
    return preview.regular;
  };

  const submit = async () => {
    const cleanTitle = title.trim();
    const cleanMsg = message.trim();
    if (cleanTitle.length < 2) {
      notify('Eksik başlık', 'Duyuru başlığı en az 2 karakter olmalıdır.');
      return;
    }
    if (cleanMsg.length < 4) {
      notify('Eksik metin', 'Duyuru metni en az 4 karakter olmalıdır.');
      return;
    }
    setSaving(true);
    try {
      const detail = await ownerApi.createAnnouncement({
        title: cleanTitle,
        message: cleanMsg,
        kind,
        audience,
        showOnShowcase: audience === 'SHOWCASE_ONLY' ? true : showOnShowcase,
        expiresInDays,
      });
      setSheetOpen(false);
      toast('Duyuru oluşturuldu');
      nav.navigate('AnnouncementDetail', { id: detail.summary.id });
    } catch (e: any) {
      notify('Oluşturulamadı', e?.message ?? 'Duyuru kaydedilirken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !items.length && !preview) {
    return (
      <Screen>
        <StatsSkeleton />
      </Screen>
    );
  }

  if (error && !items.length && !preview) {
    return (
      <Screen>
        <ErrorView message={error} onRetry={load} />
      </Screen>
    );
  }

  const activeShowcaseCount = items.filter(
    (a) => a.active && a.showOnShowcase && !isAnnouncementExpired(a.expiresAt, now),
  ).length;
  const totalSent = items.reduce((acc, a) => acc + a.sentCount, 0);

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load();
      }}
    >
      {/* Espresso Hero Kartı */}
      <View style={s.hero}>
        <View style={s.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroEyebrow}>TOPLU DUYURU & BİLDİRİMLER</Text>
            <Text style={s.heroTitle}>Müşterilerine tek yerden ulaş</Text>
            <Text style={s.heroSub}>
              Vitrin sayfanda duyuru yayınla, hedef kitleye WhatsApp sırasıyla tek dokunuşla bildir.
            </Text>
          </View>
        </View>

        <View style={s.heroStats}>
          <View style={s.heroStat}>
            <Text style={s.heroStatVal}>{activeShowcaseCount}</Text>
            <Text style={s.heroStatLbl}>Vitrinde aktif</Text>
          </View>
          <View style={s.heroDivider} />
          <View style={s.heroStat}>
            <Text style={s.heroStatVal}>{preview?.all ?? 0}</Text>
            <Text style={s.heroStatLbl}>Ulaşılabilir müşteri</Text>
          </View>
          <View style={s.heroDivider} />
          <View style={s.heroStat}>
            <Text style={s.heroStatVal}>{totalSent}</Text>
            <Text style={s.heroStatLbl}>Gönderilen</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={openCreate}
          style={({ pressed }) => [s.heroBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="add-circle-outline" size={18} color="#241915" />
          <Text style={s.heroBtnText}>Yeni duyuru oluştur</Text>
        </Pressable>
      </View>

      {items.length === 0 ? (
        <Empty
          icon="megaphone-outline"
          title="Henüz duyurun yok"
          text="Bayram tatili, çalışma saati değişikliği ya da yeni hizmet duyurusu oluşturup vitrinde yayınlayabilir ve müşterilerine gönderebilirsin."
        />
      ) : (
        <View style={s.list}>
          {items.map((item) => {
            const meta = announcementKindMeta(item.kind);
            const expired = isAnnouncementExpired(item.expiresAt, now);
            const liveOnShowcase = item.active && item.showOnShowcase && !expired;
            const pct = announcementProgressPercent(
              item.sentCount,
              item.skippedCount,
              item.totalRecipients,
            );
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => nav.navigate('AnnouncementDetail', { id: item.id })}
                style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
              >
                <View style={s.cardTop}>
                  <View style={s.kindPill}>
                    <Ionicons name={meta.icon} size={13} color={colors.brand2} />
                    <Text style={s.kindText}>{meta.label}</Text>
                  </View>
                  <View
                    style={[
                      s.statusPill,
                      liveOnShowcase ? s.statusLive : s.statusMuted,
                    ]}
                  >
                    <Text
                      style={[
                        s.statusText,
                        { color: liveOnShowcase ? colors.done : colors.muted },
                      ]}
                    >
                      {liveOnShowcase
                        ? 'Vitrinde'
                        : expired
                          ? 'Süresi doldu'
                          : !item.active
                            ? 'Kapalı'
                            : 'Yalnız mesaj'}
                    </Text>
                  </View>
                </View>

                <Text style={typography.subtitle}>{item.title}</Text>
                <Text style={typography.caption} numberOfLines={2}>
                  {item.message}
                </Text>

                <View style={s.cardMetaRow}>
                  <Text style={typography.caption}>
                    {announcementAudienceLabel(item.audience)} · {formatAnnouncementDate(item.createdAt)}
                  </Text>
                  <Ionicons name="chevron-forward-outline" size={16} color={colors.placeholder} />
                </View>

                {item.totalRecipients > 0 ? (
                  <View style={s.progWrap}>
                    <View style={s.progTrack}>
                      <View style={[s.progFill, { width: `${pct}%` }]} />
                    </View>
                    <Text style={s.progText}>
                      {item.sentCount}/{item.totalRecipients} gönderildi
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      )}

      <Sheet
        visible={sheetOpen}
        title="Yeni duyuru"
        onClose={() => !saving && setSheetOpen(false)}
      >
        <ScrollView style={{ maxHeight: 540 }} contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.md }}>
          <View style={{ gap: spacing.xs }}>
            <Text style={typography.caption}>Hazır şablonlar (dokun, doldursun)</Text>
            <View style={s.chipWrap}>
              {ANNOUNCEMENT_TEMPLATES.map((tpl) => (
                <Chip
                  key={tpl.key}
                  label={tpl.label}
                  selected={false}
                  onPress={() => applyTemplate(tpl.key)}
                />
              ))}
            </View>
          </View>

          <Field
            label="Başlık"
            value={title}
            onChangeText={setTitle}
            placeholder="Örn: Bayram çalışma saatlerimiz"
            maxLength={120}
          />

          <Field
            label="Duyuru metni (kişiselleştirmek için {ad} yazabilirsin)"
            value={message}
            onChangeText={setMessage}
            placeholder="Örn: Merhaba {ad}, bayramın 1. günü kapalıyız..."
            multiline
            maxLength={600}
            style={{ minHeight: 88, textAlignVertical: 'top' }}
          />

          <View style={{ gap: spacing.xs }}>
            <Text style={typography.caption}>Duyuru türü</Text>
            <View style={s.chipWrap}>
              {ANNOUNCEMENT_KINDS.map((k) => (
                <Chip
                  key={k.key}
                  label={k.label}
                  selected={kind === k.key}
                  onPress={() => setKind(k.key)}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: spacing.xs }}>
            <Text style={typography.caption}>Hedef kitle (WhatsApp gönderim listesi)</Text>
            <View style={s.chipWrap}>
              {ANNOUNCEMENT_AUDIENCES.map((a) => {
                const cnt = audienceCount(a.key);
                const lbl = cnt != null ? `${a.label} (${cnt})` : a.label;
                return (
                  <Chip
                    key={a.key}
                    label={lbl}
                    selected={audience === a.key}
                    onPress={() => {
                      setAudience(a.key);
                      if (a.key === 'SHOWCASE_ONLY') setShowOnShowcase(true);
                    }}
                  />
                );
              })}
            </View>
          </View>

          {audience !== 'SHOWCASE_ONLY' ? (
            <View style={{ gap: spacing.xs }}>
              <Text style={typography.caption}>İşletme vitrininde (/b/...) de görünsün mü?</Text>
              <View style={s.chipWrap}>
                <Chip
                  label="Evet, vitrinde göster"
                  selected={showOnShowcase}
                  onPress={() => setShowOnShowcase(true)}
                />
                <Chip
                  label="Hayır, yalnız mesaj"
                  selected={!showOnShowcase}
                  onPress={() => setShowOnShowcase(false)}
                />
              </View>
            </View>
          ) : null}

          {showOnShowcase || audience === 'SHOWCASE_ONLY' ? (
            <View style={{ gap: spacing.xs }}>
              <Text style={typography.caption}>Vitrinde kalma süresi</Text>
              <View style={s.chipWrap}>
                {EXPIRY_OPTIONS.map((opt) => (
                  <Chip
                    key={String(opt.days)}
                    label={opt.label}
                    selected={expiresInDays === opt.days}
                    onPress={() => setExpiresInDays(opt.days)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          <View style={s.legalNote}>
            <Ionicons name="information-circle-outline" size={16} color={colors.muted} />
            <Text style={[typography.caption, { flex: 1 }]}>
              Randevu ve çalışma saati bilgilendirmeleri serbesttir. Kampanya veya tanıtım mesajları
              için müşterilerinden ileti izni (İYS) alınmış olmalıdır.
            </Text>
          </View>

          <Button
            label={audience === 'SHOWCASE_ONLY' ? 'Vitrinde yayınla' : 'Oluştur ve gönderime geç'}
            loading={saving}
            onPress={submit}
          />
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  hero: {
    backgroundColor: '#241915',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(236, 188, 159, 0.22)',
    padding: spacing.lg,
    gap: spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#ECBC9F',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FBF3EE',
    marginTop: 4,
  },
  heroSub: {
    fontSize: 13,
    lineHeight: 19,
    color: 'rgba(251, 243, 238, 0.74)',
    marginTop: 4,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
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
    height: 26,
    backgroundColor: 'rgba(236, 188, 159, 0.16)',
    marginHorizontal: spacing.sm,
  },
  heroStatVal: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FBF3EE',
    fontVariant: ['tabular-nums'],
  },
  heroStatLbl: {
    fontSize: 11,
    color: '#BFA99E',
  },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ECBC9F',
    borderRadius: radius.pill,
    paddingVertical: 12,
  },
  heroBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#241915',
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
    gap: spacing.xs,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: 2,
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
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  progWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 4,
  },
  progTrack: {
    flex: 1,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
    overflow: 'hidden',
  },
  progFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.green,
  },
  progText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.muted,
    fontVariant: ['tabular-nums'],
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  legalNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.soft,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
}));
