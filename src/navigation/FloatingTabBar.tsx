import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '../context/ThemeContext';
import { radius } from '../core/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const ICONS: Record<string, [IconName, IconName]> = {
  Today: ['today', 'today-outline'],
  Requests: ['mail', 'mail-outline'],
  QuickQr: ['qr-code', 'qr-code-outline'],
  Calendar: ['calendar', 'calendar-outline'],
  Profile: ['person-circle', 'person-circle-outline'],
};

const FALLBACK_ICON: [IconName, IconName] = ['ellipse', 'ellipse-outline'];

const ACTIVE_COLOR = '#F2C8AC';
const INACTIVE_COLOR = '#9F8A7F';

export function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useStyles();

  return (
    <View style={[s.outer, { backgroundColor: colors.cream, paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={s.pill}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const options = descriptors[route.key].options;
          const label = options.title ?? route.name;
          const badge = options.tabBarBadge;
          const badgeText = badge != null && badge !== '' ? String(badge) : null;
          const [activeIcon, inactiveIcon] = ICONS[route.name] ?? FALLBACK_ICON;
          const color = focused ? ACTIVE_COLOR : INACTIVE_COLOR;

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({ type: 'tabLongPress', target: route.key });
          };

          return (
            <Pressable
              key={route.key}
              style={s.tab}
              onPress={onPress}
              onLongPress={onLongPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? (badgeText ? `${label}, ${badgeText} yeni` : label)}
            >
              <View style={s.iconWrap}>
                <Ionicons name={focused ? activeIcon : inactiveIcon} size={22} color={color} />
                {badgeText ? (
                  <View style={s.badge}>
                    <Text style={s.badgeText} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                      {badgeText}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={[s.label, { color, fontWeight: focused ? '700' : '600' }]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((_c, { scheme }) => ({
  outer: {
    paddingHorizontal: 14,
    paddingTop: 6,
  },
  pill: {
    backgroundColor: scheme === 'dark' ? '#241B17' : '#231814',
    borderRadius: radius.pill,
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: scheme === 'dark' ? 'rgba(236, 188, 159, 0.24)' : 'rgba(236, 188, 159, 0.16)',
    shadowColor: '#120A07',
    shadowOpacity: 0.32,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  tab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: '#ECBC9F',
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#231814',
    fontSize: 10,
    fontWeight: '700',
  },
  label: {
    fontSize: 10.5,
  },
}));
