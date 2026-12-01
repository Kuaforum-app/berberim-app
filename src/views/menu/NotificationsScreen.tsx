import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Empty, ErrorView, ListScreen, Loading } from '../../components/ui';
import { dayNumber, dayShort, hm, relativeDay, todayIso } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../viewmodels/useNotifications';
import { usePushPermission } from '../../viewmodels/usePushPermission';
import type { PanelNotification } from '../../models/types';

/** Bildirim kaydı: son 7 günün işletmeye giden bildirimleri (istek, iptal, hatırlatma, ekibe katılan). */
export function NotificationsScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const { data, loading, refreshing, error, reload, silentReload, refresh, date, setDate, days } = useNotifications();
  const push = usePushPermission();

  // Sunucu yapılacakları (ACTION) zaten en üste sıralar; burada yalnız sayıyı gösteriyoruz.
  const actionCount = (data ?? []).filter((n) => n.state === 'ACTION').length;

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
        <Text style={s.time}>{hm(item.createdAt)}</Text>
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
      <View style={s.stripWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
          {days.map((d) => {
            const on = d === date;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                key={d}
                onPress={() => setDate(d)}
                style={[s.day, on && s.dayOn]}
              >
                <Text style={[s.dayName, on && { color: colors.onBrand }]}>{dayShort(d)}</Text>
                <Text style={[s.dayNum, on && { color: colors.onBrand }]}>{dayNumber(d)}</Text>
                {d === todayIso() ? (
                  <View style={[s.dot, on && { backgroundColor: colors.onBrand }]} />
                ) : (
                  <View style={s.dotEmpty} />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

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

      {loading && !data ? (
        <Loading />
      ) : error && !data ? (
        <ErrorView message={error} onRetry={reload} />
      ) : (
        <ListScreen
          data={data ?? []}
          renderItem={renderItem}
          keyExtractor={(n) => String(n.id)}
          refreshing={refreshing}
          onRefresh={refresh}
        >
          <View style={{ gap: spacing.md }}>
            <Text style={s.title}>{relativeDay(date)}</Text>
            <Text style={typography.caption}>Bildirimler 90 gün saklanır.</Text>
            {actionCount > 0 ? <Text style={[s.state, { color: colors.brand2 }]}>{actionCount} iş seni bekliyor</Text> : null}
            {(data ?? []).length === 0 && (
              <Empty icon="notifications-off-outline" title="Bu gün bildirim yok" />
            )}
          </View>
        </ListScreen>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  permWarn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, backgroundColor: colors.warningSoft, borderBottomWidth: 1, borderBottomColor: colors.border },
  permBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
  stripWrap: { backgroundColor: colors.cream, borderBottomWidth: 1, borderBottomColor: colors.border },
  strip: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: 2 },
  day: { width: 46, paddingVertical: 6, borderRadius: radius.md, gap: 3, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.green },
  dayName: { fontSize: 11, fontWeight: '600', color: colors.muted },
  dayNum: { fontSize: 15, fontWeight: '700', color: colors.ink },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.green },
  dotEmpty: { height: 5 },
  title: { fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.border },
  time: { width: 46, fontSize: 13, fontWeight: '800', color: colors.ink },
  content: { flex: 1, gap: 2 },
  state: { fontSize: 12, fontWeight: '700' },
}));
