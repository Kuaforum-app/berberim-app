import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { sayiMetni } from '../core/bildirimSayisi';

export function BellButton({ count, onPress }: { count: number; onPress: () => void }) {
  const { colors } = useTheme();
  const s = useStyles();
  const badge = sayiMetni(count);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={s.btn}
      accessibilityRole="button"
      accessibilityLabel={badge ? `Bildirimler, ${count} bekleyen` : 'Bildirimler'}
    >
      <Ionicons name="notifications-outline" size={24} color={colors.ink} />
      {badge ? (
        <View style={s.badge} pointerEvents="none">
          <Text style={s.badgeText} allowFontScaling={false}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  btn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.danger,
    borderWidth: 2,
    borderColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.onBrand, fontSize: 10, fontWeight: '700' },
}));
