import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StatusBar, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FadeIn } from '../../components/FadeIn';
import { Gradient } from '../../components/Gradient';
import { useSession } from '../../context/SessionContext';
import { useReducedMotion } from '../../core/reducedMotion';
import { setFlag, welcomeKey } from '../../core/storage/prefs';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { type Palette } from '../../core/theme';

type Icon = React.ComponentProps<typeof Ionicons>['name'];

/**
 * İlk girişte bir kez gösterilir. Sahibi işletme kurulumuna, çalışanı kendi profiline yönlendirir.
 */
export function WelcomeScreen() {
  const s = useStyles();
  const { colors } = useTheme();
  const nav = useNavigation<any>();
  const { session, isOwner } = useSession();
  const first = session?.fullName.split(' ')[0] ?? '';

  // Logo: hafif büyüyerek gelir, sonra yavaşça "nefes alır"
  const pop = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      // Hareketi azalt: logo hemen yerinde, nefes döngüsü yok
      pop.setValue(1);
      return;
    }
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pop, breathe, reduced]);

  const points: { icon: Icon; text: string }[] = isOwner
    ? [
        { icon: 'storefront-outline', text: 'İşletme bilgilerin, saatlerin ve fotoğrafların' },
        { icon: 'cut-outline', text: 'Hizmetlerin ve fiyatların' },
        { icon: 'qr-code-outline', text: 'QR kodun: müşteri okutur, randevu ister' },
      ]
    : [
        { icon: 'person-circle-outline', text: 'Fotoğrafın ve unvanın' },
        { icon: 'cut-outline', text: 'Yaptığın hizmetler' },
        { icon: 'notifications-outline', text: 'Sana gelen istekler anında telefonunda' },
      ];

  const finish = async (go: boolean) => {
    if (session) await setFlag(welcomeKey(session.staffId));
    const routes: { name: string; params?: object }[] = [{ name: 'Tabs' }];
    if (go) routes.push(isOwner ? { name: 'Setup' } : { name: 'MyProfile', params: { setup: true } });
    nav.reset({ index: routes.length - 1, routes });
  };

  return (
    <Gradient style={s.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.body}>
          <Animated.View
            style={[
              s.logo,
              {
                opacity: pop,
                transform: [
                  { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
                  { translateY: breathe.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
                ],
              },
            ]}
          >
            <Image source={require('../../../assets/brand-mark-dark.png')} style={{ width: 88, height: 88 }} accessibilityIgnoresInvertColors />
          </Animated.View>

          <FadeIn delay={180}>
            <Text style={s.hello}>Hoş geldin{first ? `, ${first}` : ''} 👋</Text>
          </FadeIn>
          <FadeIn delay={300}>
            <Text style={s.lead}>
              {isOwner
                ? `${session?.businessName ?? 'İşletmeni'} birkaç dakikada müşterilerine hazır hale getirelim.`
                : `${session?.businessName ?? 'Ekibe'} hoş geldin. Önce profilini tamamlayalım ki müşteriler seni tanısın.`}
            </Text>
          </FadeIn>

          <View style={s.points}>
            {points.map((p, i) => (
              <FadeIn key={p.text} delay={460 + i * 120}>
                <View style={s.point}>
                  <View style={s.pointIcon}>
                    <Ionicons name={p.icon} size={20} color={colors.accent} />
                  </View>
                  <Text style={s.pointText}>{p.text}</Text>
                </View>
              </FadeIn>
            ))}
          </View>
        </View>

        <FadeIn delay={880} style={s.foot}>
          <Pressable accessibilityRole="button" style={({ pressed }) => [s.primary, pressed && { transform: [{ scale: 0.98 }] }]} onPress={() => finish(true)}>
            <Text style={s.primaryText}>{isOwner ? 'İşletmemi hazırlayalım' : 'Profilimi tamamlayalım'}</Text>
            <Ionicons name="arrow-forward-outline" size={20} color={colors.onBrand} />
          </Pressable>
          <Pressable accessibilityRole="button" style={s.skip} onPress={() => finish(false)}>
            <Text style={s.skipText}>Şimdilik geç</Text>
          </Pressable>
        </FadeIn>
      </SafeAreaView>
    </Gradient>
  );
}

const useStyles = makeStyles((colors: Palette, { typography }) => ({
  root: { flex: 1 },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, gap: 16 },
  logo: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  hello: { ...typography.display, color: colors.white },
  lead: { ...typography.body, color: colors.accent, lineHeight: 24 },
  points: { gap: 12, marginTop: 16 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pointIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(236, 188, 159, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointText: { ...typography.body, color: colors.white, flex: 1 },
  foot: { paddingHorizontal: 24, paddingBottom: 20, gap: 8 },
  primary: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
  },
  primaryText: { ...typography.title, color: colors.onBrand },
  skip: {
    alignItems: 'center',
    paddingVertical: 15,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(236, 188, 159, 0.55)',
    minHeight: 44,
  },
  skipText: { ...typography.subtitle, color: colors.accent },
}));
