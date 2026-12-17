import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { Button, Empty, ErrorView, Loading, SectionTitle, Pill } from '../../components/ui';
import { addDays, dayLong, hm, todayIso } from '../../core/format';
import { spacing, radius } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../viewmodels/useNotifications';
import { usePushPermission } from '../../viewmodels/usePushPermission';
import type { PanelNotification } from '../../models/types';

/** Bildirim kaydı: son 7 günün işletmeye giden bildirimleri (istek, iptal, hatırlatma, ekibe katılan). */
export function NotificationsScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const vm = useNotifications();
  const { pending, history, loading, refreshing, error, reload, silentReload, refresh, loadMore, moreAvailable, loadingMore } = vm;
  const push = usePushPermission();

  useFocusEffect(useCallback(() => {
    void silentReload();
  }, [silentReload]));

  const onRefresh = useCallback(async () => {
    await refresh();
  }, [refresh]);

  const renderNotificationItem = ({ item, isLast }: { item: PanelNotification; isLast: boolean }) => {
    let iconName: React.ComponentProps<typeof Ionicons>['name'];
    let iconColor: string;
    switch (item.type) {
      case 'REQUEST':
        iconName = 'mail-unread-outline';
        iconColor = colors.brand2;
        break;
      case 'CANCELED':
        iconName = 'close-circle-outline';
        iconColor = colors.danger;
        break;
      case 'REMINDER':
        iconName = 'alarm-outline';
        iconColor = colors.brand2;
        break;
      case 'STAFF_JOINED':
        iconName = 'person-add-outline';
        iconColor = colors.brand2;
        break;
      default:
        iconName = 'notifications-outline';
        iconColor = colors.muted;
    }

    const onPress = () => {
      if (item.type === 'REQUEST') {
        nav.navigate('Tabs', { screen: 'Requests' });
      } else if (item.type === 'STAFF_JOINED') {
        nav.navigate('Staff');
      } else if (item.type === 'SUBSCRIPTION') {
        nav.navigate('Plan');
      } else if (item.appointmentId != null) {
        const params: { date: string; appointmentId?: number } = { date: item.createdAt.slice(0, 10) };
        if (item.type === 'REMINDER') {
          params.appointmentId = item.appointmentId;
        }
        nav.navigate('Tabs', { screen: 'Calendar', params });
      }
    };

    const day = dayTag(item.createdAt);
    const timeStr = hm(item.createdAt);
    const titleWithIcon = `${iconName === 'alarm-outline' ? '⏰' : iconName === 'mail-unread-outline' ? '✉️' : ''} ${timeStr} · ${item.title}`;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${timeStr}, ${item.title}${item.stateLabel ? `, ${item.stateLabel}` : ''}`}
        onPress={onPress}
        style={({ pressed }) => [s.item, pressed && { backgroundColor: colors.neutralSoft }, !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
      >
        <View style={s.itemTopRow}>
          <Text style={s.itemTitle}>{titleWithIcon}</Text>
          <Text style={s.itemTimestamp}>{day ? `${day} ${timeStr}` : timeStr}</Text>
        </View>
        {item.body ? <Text style={s.itemBody} numberOfLines={2}>{item.body}</Text> : null}
        {item.stateLabel ? (
          <Pill
            label={item.stateLabel}
            tone={item.state === 'ACTION' ? 'accent' : item.state === 'DONE' && /tamamland/i.test(item.stateLabel) ? 'done' : 'pending'}
          />
        ) : null}
      </Pressable>
    );
  };

  const renderPendingSection = () => {
    if (pending.length === 0) {
      return (
        <View style={s.allDone}>
          <Ionicons name="checkmark-circle-outline" size={20} color={colors.done} />
          <Text style={typography.caption}>Bekleyen iş yok, hepsi halledilmiş.</Text>
        </View>
      );
    }

    return (
      <View style={s.section}>
        <SectionTitle title={`BEKLEYEN · ${pending.length}`} />
        <View style={[s.card, { borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' }]}>
          {pending.map((item, index) => (
            <Pressable key={`p${item.id}`} onPress={() => {
              if (item.type === 'REQUEST') {
                nav.navigate('Tabs', { screen: 'Requests' });
              } else if (item.type === 'STAFF_JOINED') {
                nav.navigate('Staff');
              } else if (item.type === 'SUBSCRIPTION') {
                nav.navigate('Plan');
              } else if (item.appointmentId != null) {
                const params: { date: string; appointmentId?: number } = { date: item.createdAt.slice(0, 10) };
                if (item.type === 'REMINDER') {
                  params.appointmentId = item.appointmentId;
                }
                nav.navigate('Tabs', { screen: 'Calendar', params });
              }
            }}>
              {renderNotificationItem({ item, isLast: index === pending.length - 1 })}
            </Pressable>
          ))}
        </View>
      </View>
    );
  };

  const renderHistorySection = () => {
    return (
      <View style={s.section}>
        <Text style={typography.eyebrow}>GEÇMİŞ</Text>
        {history.length === 0 ? (
          <Empty icon="time-outline" title="Geçmiş boş" text="Son 30 günde biten iş ya da bilgi bildirimi yok." />
        ) : (
          <View style={[s.card, { borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' }]}>
            {history.map((item, index) => (
              <Pressable key={`h${item.id}`} onPress={() => {
                if (item.type === 'REQUEST') {
                  nav.navigate('Tabs', { screen: 'Requests' });
                } else if (item.type === 'STAFF_JOINED') {
                  nav.navigate('Staff');
                } else if (item.appointmentId != null) {
                  const params: { date: string; appointmentId?: number } = { date: item.createdAt.slice(0, 10) };
                  if (item.type === 'REMINDER') {
                    params.appointmentId = item.appointmentId;
                  }
                  nav.navigate('Tabs', { screen: 'Calendar', params });
                }
              }}>
                {renderNotificationItem({ item, isLast: index === history.length - 1 })}
              </Pressable>
            ))}
            {moreAvailable ? (
              <Button
                label="Daha eski bildirimler"
                variant="secondary"
                small
                onPress={loadMore}
                loading={loadingMore}
                style={{ margin: spacing.md, marginTop: spacing.sm }}
              />
            ) : (
              <Text style={s.footerNote}>Bildirimler 90 gün saklanır.</Text>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand2} />}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxxl, gap: spacing.lg }}
        keyboardShouldPersistTaps="handled"
      >
        {push.denied && (
          <View style={s.pushBanner}>
            <View style={s.pushBannerLeft}>
              <Text style={s.pushBannerIcon}>🔕</Text>
              <View>
                <Text style={[s.pushBannerTitle, { color: colors.warning }]}>Bildirim izni kapalı</Text>
                <Text style={s.pushBannerText}>Yeni istekleri kaçırmamak için aç.</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ayarlar"
              onPress={push.openSettings}
              hitSlop={8}
              style={s.pushBannerAction}
            >
              <Text style={[s.pushBannerActionText, { color: colors.warning }]}>Ayarlar</Text>
            </Pressable>
          </View>
        )}

        {loading ? (
          <Loading />
        ) : error && !vm.hasData ? (
          <ErrorView message={error} onRetry={reload} />
        ) : (
          <>
            {renderPendingSection()}
            <View style={{ height: spacing.sm }} />
            {renderHistorySection()}
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** Bugün değilse saatin altına "Dün" ya da "28 Kas Cum" gibi kısa gün. */
function dayTag(createdAt: string): string | null {
  const d = createdAt.slice(0, 10);
  const today = todayIso();
  if (d === today) return null;
  if (d === addDays(today, -1)) return 'Dün';
  const [num, month] = dayLong(d).split(' ');
  return `${num} ${month.slice(0, 3)}`;
}

const useStyles = makeStyles((colors) => ({
  section: { gap: spacing.sm },
  card: { /* borderRadius, border, backgroundColor, overflow set inline */ },
  item: {
    padding: spacing.md,
    minHeight: 56,
  },
  itemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  itemTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.ink,
    flex: 1,
    marginRight: spacing.sm,
  },
  itemTimestamp: {
    fontSize: 11,
    fontWeight: '400',
    color: colors.muted,
    flexShrink: 0,
  },
  itemBody: {
    fontSize: 12,
    fontWeight: '400',
    color: colors.muted,
    marginBottom: 4,
  },
  allDone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  pushBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  pushBannerLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  pushBannerIcon: {
    fontSize: 16,
    marginTop: 1,
  },
  pushBannerTitle: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  pushBannerText: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
    color: colors.ink,
    marginTop: 1,
  },
  pushBannerAction: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    flexShrink: 0,
  },
  pushBannerActionText: {
    fontSize: 11,
    fontWeight: '600',
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '400',
    color: colors.muted,
    paddingVertical: spacing.md,
  },
}));
