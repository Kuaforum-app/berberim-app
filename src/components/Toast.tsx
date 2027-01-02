import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { onToast, type ToastMessage } from '../core/toast';
import { makeStyles, useTheme } from '../context/ThemeContext';
import { radius, spacing } from '../core/theme';

/** Uygulamanın en üstünde durur; toast() çağrılınca üstten kayarak çıkar, 2,2 sn sonra kaybolur (butonların üstüne binmez). */
export function ToastHost() {
  const { colors, scheme } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<ToastMessage | null>(null);
  const v = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () =>
      onToast((t) => {
        setMsg(t);
        if (timer.current) clearTimeout(timer.current);
        v.stopAnimation();
        Animated.timing(v, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
        timer.current = setTimeout(() => {
          Animated.timing(v, { toValue: 0, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
            if (finished) setMsg(null);
          });
        }, 2200);
      }),
    [v],
  );

  if (!msg) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        s.toast,
        {
          top: insets.top + 12,
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }],
        },
      ]}
    >
      <Ionicons name={msg.icon ?? 'checkmark-circle'} size={20} color={scheme === 'dark' ? colors.onBrand : colors.accent} />
      <Text style={s.text}>{msg.text}</Text>
    </Animated.View>
  );
}

const useStyles = makeStyles((colors) => ({
  toast: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.ink,
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  text: { color: colors.onBrand, fontSize: 15, fontWeight: '600', flex: 1 },
}));
