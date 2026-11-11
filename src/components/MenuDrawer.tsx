import { Ionicons } from '@expo/vector-icons';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { spacing } from '../core/theme';
import { MenuContent } from '../views/menu/MenuScreen';

interface DrawerValue {
  openMenu: () => void;
  closeMenu: () => void;
}

const Ctx = createContext<DrawerValue | null>(null);

export function useMenuDrawer(): DrawerValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useMenuDrawer, MenuDrawerProvider içinde kullanılmalı.');
  return v;
}

/** Sağ üstteki ☰ düğmesi: menü çekmecesini açar. */
export function MenuButton({ color }: { color?: string }) {
  const { colors } = useTheme();
  const s = useStyles();
  const { openMenu } = useMenuDrawer();
  return (
    <Pressable onPress={openMenu} hitSlop={10} style={s.menuBtn} accessibilityLabel="Menüyü aç">
      <Ionicons name="menu" size={26} color={color ?? colors.ink} />
    </Pressable>
  );
}

/**
 * Menü çekmecesi: sağdan kayarak açılır, arkası kararır; boşluğa dokununca ya da bir öğe seçilince kapanır.
 * (Ek paket gerektirmez; Expo Go'da da çalışır.)
 */
export function MenuDrawerProvider({ children }: { children: React.ReactNode }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const [visible, setVisible] = useState(false);
  const v = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const width = Math.min(360, Dimensions.get('window').width * 0.86);

  const openMenu = useCallback(() => setVisible(true), []);
  const closeMenu = useCallback(() => {
    Animated.timing(v, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setVisible(false));
  }, [v]);

  useEffect(() => {
    if (visible) Animated.timing(v, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [visible, v]);

  const value = useMemo(() => ({ openMenu, closeMenu }), [openMenu, closeMenu]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <Modal visible={visible} transparent animationType="none" onRequestClose={closeMenu} statusBarTranslucent>
        <Animated.View style={[StyleSheet.absoluteFill, s.backdrop, { opacity: v }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeMenu} accessibilityLabel="Menüyü kapat" />
        </Animated.View>
        <Animated.View
          style={[
            s.panel,
            { width, paddingTop: insets.top, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [width, 0] }) }] },
          ]}
        >
          <View style={s.head}>
            <Text style={typography.title}>Menü</Text>
            <Pressable onPress={closeMenu} hitSlop={10} accessibilityLabel="Kapat">
              <Ionicons name="close" size={26} color={colors.ink} />
            </Pressable>
          </View>
          <MenuContent onNavigate={closeMenu} bottomInset={insets.bottom} />
        </Animated.View>
      </Modal>
    </Ctx.Provider>
  );
}

const useStyles = makeStyles((colors) => ({
  menuBtn: { padding: 4 },
  backdrop: { backgroundColor: colors.overlay },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    backgroundColor: colors.cream,
    borderTopLeftRadius: 22,
    borderBottomLeftRadius: 22,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
}));
