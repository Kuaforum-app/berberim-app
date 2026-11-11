import { requireOptionalNativeModule } from 'expo-modules-core';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

import { useTheme } from '../context/ThemeContext';
import { gradients } from '../core/theme';

/**
 * Markanın mor → turuncu geçişi (sol üstten sağ alta).
 * expo-linear-gradient yerel modül ister: bu paketle alınmamış eski bir APK'da çökmesin diye modül yoksa
 * düz ana renge düşer. Yeni APK'da geçiş görünür.
 */
const hasNative = requireOptionalNativeModule('ExpoLinearGradient') != null;

export function Gradient({ style, children }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const { scheme, colors } = useTheme();
  if (!hasNative) return <View style={[{ backgroundColor: colors.green }, style]}>{children}</View>;
  const g = gradients[scheme];
  return (
    <LinearGradient colors={g.colors} locations={g.locations} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>
      {children}
    </LinearGradient>
  );
}
