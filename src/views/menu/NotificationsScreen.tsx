import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Empty, ErrorView, ListScreen, Loading, SectionTitle, Note, Pill } from '../../components/ui';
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
        <Ionicons name={iconName} size={20} color={iconColor} />
        <View style={s.content}>
          <Text style={typography.subtitle} numberOfLines={1}>{item.title}</Text>
          {item.body ? <Text style={typography.caption} numberOfLines={2}>{item.body}</Text> : null}
          {/* DONE "halloldu" demek, her zaman "Tamamlandı" değil (süresi dolan / reddedilen istek de DONE
              gelir): sunucunun etiketi gösterilir, yeşil yalnız gerçekten tamamlanınca. */}
          {item.stateLabel ? (
            <Pill
              label={item.stateLabel}
              tone={item.state === 'ACTION' ? 'accent' : item.state === 'DONE' && /tamamland/i.test(item.stateLabel) ? 'done' : 'pending'}
            />
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      {push.denied ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
        <Note
          icon="notifications-off-outline"
          tone="warning"
          text="Bildirim izni kapalı: uygulama kapalıyken yeni randevu isteklerini ve hatırlatmaları göremezsin."
          actionLabel="Ayarları aç"
          onPress={push.openSettings}
        />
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
              <Ionicons name="checkmark-circle-outline" size={20} color={colors.done} />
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
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.border },
  timeCol: { width: 50, gap: 1 },
  time: { fontSize: 13, fontWeight: '600', color: colors.ink },
  day: { fontSize: 11, fontWeight: '600', color: colors.muted },
  allDone: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  content: { flex: 1, gap: 2 },
}));
