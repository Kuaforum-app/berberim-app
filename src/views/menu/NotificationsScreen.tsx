import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Empty, ErrorView, ListScreen, Loading, SectionTitle } from '../../components/ui';
import { addDays, dayLong, hm, todayIso } from '../../core/format';
import { spacing } from '../../core/theme';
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
  const { pending, history, loading, refreshing, error, reload, silentReload, refresh } = vm;
  const push = usePushPermission();


  useFocusEffect(useCallback(() => {
    void silentReload();
  }, [silentReload]));

  const renderItem = ({ item }: { item: PanelNotification }) => {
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
        iconColor = colors.green;
        break;
      case 'STAFF_JOINED':
        iconName = 'person-add-outline';
        iconColor = colors.green;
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
      } else if (item.appointmentId != null) {
        const params: { date: string; appointmentId?: number } = { date: item.createdAt.slice(0, 10) };
        if (item.type === 'REMINDER') {
          params.appointmentId = item.appointmentId;
        }
        nav.navigate('Tabs', { screen: 'Calendar', params });
      }
    };

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${hm(item.createdAt)}, ${item.title}${item.stateLabel ? `, ${item.stateLabel}` : ''}`}
        onPress={onPress}
        style={({ pressed }) => [s.row, pressed && { backgroundColor: colors.neutralSoft }]}
      >
        <View style={s.timeCol}>
          <Text style={s.time}>{hm(item.createdAt)}</Text>
          {dayTag(item.createdAt) ? <Text style={s.day}>{dayTag(item.createdAt)}</Text> : null}
        </View>
        <Ionicons name={iconName} size={18} color={iconColor} />
        <View style={s.content}>
          <Text style={[typography.body, { fontWeight: '700' }]} numberOfLines={1}>{item.title}</Text>
          {item.body ? <Text style={typography.caption} numberOfLines={2}>{item.body}</Text> : null}
          {item.stateLabel ? (
            <Text style={[s.state, item.state === 'ACTION' ? { color: colors.brand2 } : item.state === 'DONE' ? { color: colors.green } : { color: colors.muted }]}>
              {item.state === 'DONE' ? '✓ ' : ''}
              {item.stateLabel}
            </Text>
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      {push.denied ? (
        <View style={s.permWarn} accessibilityRole="alert">
          <Ionicons name="notifications-off-outline" size={20} color={colors.warning} />
          <Text style={[typography.caption, { flex: 1 }]}>
            Bildirim izni kapalı: uygulama kapalıyken yeni randevu isteklerini ve hatırlatmaları göremezsin.
          </Text>
          <Pressable accessibilityRole="button" onPress={push.openSettings} style={s.permBtn}>
            <Text style={[typography.caption, { fontWeight: '700', color: colors.green }]}>Ayarları aç</Text>
          </Pressable>
        </View>
      ) : null}

      {loading ? (
        <Loading />
      ) : error && !vm.hasData ? (
        <ErrorView message={error} onRetry={reload} />
      ) : (
        <ListScreen
          data={history}
          renderItem={renderItem}
          keyExtractor={(n) => `h${n.id}`}
          refreshing={refreshing}
          onRefresh={refresh}
          footer={
            history.length === 0 ? (
              <Empty icon="time-outline" title="Geçmiş boş" text="Son 30 günde biten iş ya da bilgi bildirimi yok." />
            ) : vm.moreAvailable ? (
              <Button label="Daha eski bildirimler" variant="secondary" small onPress={vm.loadMore} loading={vm.loadingMore} />
            ) : (
              <Text style={[typography.caption, { textAlign: 'center' }]}>Bildirimler 90 gün saklanır.</Text>
            )
          }
        >
          <SectionTitle title={pending.length > 0 ? `BEKLEYEN · ${pending.length}` : 'BEKLEYEN'} />
          {pending.length === 0 ? (
            <View style={s.allDone}>
              <Ionicons name="checkmark-circle" size={20} color={colors.green} />
              <Text style={typography.caption}>Bekleyen iş yok, hepsi halledilmiş.</Text>
            </View>
          ) : (
            <View>{pending.map((item) => <View key={`p${item.id}`}>{renderItem({ item })}</View>)}</View>
          )}
          <View style={{ height: spacing.sm }} />
          <SectionTitle title="GEÇMİŞ" />
        </ListScreen>
      )}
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
  permWarn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, backgroundColor: colors.warningSoft, borderBottomWidth: 1, borderBottomColor: colors.border },
  permBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.border },
  timeCol: { width: 50, gap: 1 },
  time: { fontSize: 13, fontWeight: '800', color: colors.ink },
  day: { fontSize: 11, fontWeight: '600', color: colors.muted },
  allDone: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  content: { flex: 1, gap: 2 },
  state: { fontSize: 12, fontWeight: '700' },
}));
