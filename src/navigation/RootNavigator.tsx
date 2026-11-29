import { Ionicons } from '@expo/vector-icons';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Linking from 'expo-linking';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Gradient } from '../components/Gradient';
import { MenuButton, MenuDrawerProvider } from '../components/MenuDrawer';
import { Loading } from '../components/ui';
import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { getFlag, welcomeKey } from '../core/storage/prefs';
import { makeStyles, useTheme } from '../context/ThemeContext';
import { fonts, type Palette } from '../core/theme';
import { usePushNotifications } from '../viewmodels/usePushNotifications';
import { navigationRef } from './navigationRef';
import { AuthScreen } from '../views/auth/AuthScreen';
import { ForgotPasswordScreen } from '../views/auth/ForgotPasswordScreen';
import { JoinScreen } from '../views/auth/JoinScreen';
import { CalendarScreen } from '../views/calendar/CalendarScreen';
import { ManualAppointmentScreen } from '../views/manual/ManualAppointmentScreen';
import { BusinessProfileScreen } from '../views/menu/BusinessProfileScreen';
import { BusinessHoursScreen } from '../views/menu/BusinessHoursScreen';
import { DeleteAccountScreen } from '../views/menu/DeleteAccountScreen';
import { MyProfileScreen } from '../views/menu/MyProfileScreen';
import { QrScreen } from '../views/menu/QrScreen';
import { StatsScreen } from '../views/menu/StatsScreen';
import { NotificationsScreen } from '../views/menu/NotificationsScreen';
import { WorksScreen } from '../views/menu/WorksScreen';
import { ServicesScreen } from '../views/menu/ServicesScreen';
import { StaffScreen } from '../views/menu/StaffScreen';
import { PreviewScreen } from '../views/onboarding/PreviewScreen';
import { SetupScreen } from '../views/onboarding/SetupScreen';
import { WelcomeScreen } from '../views/onboarding/WelcomeScreen';
import { RequestsScreen } from '../views/requests/RequestsScreen';
import { TodayScreen } from '../views/today/TodayScreen';

const Tab = createBottomTabNavigator();

/** Davet linki uygulamada açılırsa (hadibakima://davet/K7M-42P) giriş yapılmamışken katılım ekranı kod hazır açılır. */
const inviteLinking = {
  prefixes: [Linking.createURL('/'), 'hadibakima://', 'berberim://'],
  config: { screens: { Auth: '', Join: 'davet/:code' } },
};
const Stack = createNativeStackNavigator();

const navTheme = (colors: Palette, dark: boolean) => {
  const base = dark ? DarkTheme : DefaultTheme;
  return { ...base, colors: { ...base.colors, background: colors.cream, primary: colors.green, card: colors.surface, text: colors.ink, border: colors.border } };
};
const makeHeader = (colors: Palette) => ({ headerStyle: { backgroundColor: colors.cream }, headerShadowVisible: false, headerTitleStyle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink }, headerTintColor: colors.green, headerBackTitle: 'Geri' });

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const ICONS: Record<string, [IconName, IconName]> = {
  Today: ['today', 'today-outline'],
  Requests: ['notifications', 'notifications-outline'],
  QuickQr: ['qr-code', 'qr-code'],
  Calendar: ['calendar', 'calendar-outline'],
  Profile: ['person-circle', 'person-circle-outline'],
};

/** Profil sekmesi: sahip için işletme profili (görüntüle + düzenle), çalışan için kendi profili. */
function ProfileTab() {
  const { isOwner } = useSession();
  return isOwner ? <PreviewScreen view /> : <MyProfileScreen />;
}

/** Ortadaki yuvarlak, öne çıkan QR düğmesi (sahip ve çalışan: müşteriye hemen okutmak için). */
function QrTabButton({ onPress, accessibilityState }: { onPress?: (e: any) => void; accessibilityState?: { selected?: boolean } }) {
  const selected = !!accessibilityState?.selected;
  const { colors } = useTheme();
  const qr = useQrStyles();
  return (
    <Pressable onPress={onPress} style={qr.wrap} accessibilityRole="button" accessibilityLabel="Hızlı QR kod">
      <View style={[qr.ring, selected && { transform: [{ scale: 0.95 }] }]}> 
        <Gradient style={qr.circle}>
          <Ionicons name="qr-code" size={26} color={colors.white} />
        </Gradient>
      </View>
    </Pressable>
  );
}

const useQrStyles = makeStyles((colors, { shadow }) => ({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ring: {
    width: 62,
    height: 62,
    borderRadius: 31,
    padding: 4,
    marginTop: -22,
    backgroundColor: colors.surface,
    ...shadow,
  },
  circle: { flex: 1, borderRadius: 27, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
}));

function Tabs() {
  const { pending } = useBadge();
  const { colors } = useTheme();
  const header = makeHeader(colors);
  return (
    <MenuDrawerProvider>
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...header,
        // Menü sağ üstte: ☰ ile sağdan açılan çekmece
        headerRight: () => (
          <View style={{ marginRight: 12 }}>
            <MenuButton />
          </View>
        ),
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontWeight: '700', fontSize: 12 },
        tabBarIcon: ({ focused, color, size }) => <Ionicons name={ICONS[route.name][focused ? 0 : 1]} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: 'Bugün', headerShown: false }} />
      <Tab.Screen name="Requests" component={RequestsScreen} options={{ title: 'İstekler', tabBarBadge: pending > 0 ? pending : undefined, tabBarBadgeStyle: { backgroundColor: colors.warning, color: colors.onBrand } }} />
      <Tab.Screen
        name="QuickQr"
        component={QrScreen}
        options={{ title: 'QR kod', tabBarLabel: () => null, tabBarButton: (props) => <QrTabButton onPress={props.onPress ?? undefined} accessibilityState={props.accessibilityState} /> }}
      />
      <Tab.Screen name="Calendar" component={CalendarScreen} options={{ title: 'Takvim' }} />
      <Tab.Screen name="Profile" component={ProfileTab} options={{ title: 'Profil' }} />
    </Tab.Navigator>
    </MenuDrawerProvider>
  );
}

/** Bu hesap hoş geldin ekranını bu cihazda gördü mü (null: bakılıyor). */
function useWelcomeSeen(staffId: number | null): boolean | null {
  const [seen, setSeen] = useState<{ id: number; v: boolean } | null>(null);
  useEffect(() => {
    if (staffId == null) return;
    let alive = true;
    getFlag(welcomeKey(staffId)).then((v) => alive && setSeen({ id: staffId, v }));
    return () => {
      alive = false;
    };
  }, [staffId]);
  if (staffId == null) return null;
  return seen && seen.id === staffId ? seen.v : null;
}

export function RootNavigator() {
  const { loading, session } = useSession();
  usePushNotifications();
  const welcomeSeen = useWelcomeSeen(session?.staffId ?? null);
  const { colors, scheme } = useTheme();
  const header = makeHeader(colors);
  const booting = loading || (!!session && welcomeSeen === null);
  useEffect(() => {
    if (!booting) SplashScreen.hideAsync().catch(() => {});
  }, [booting]);
  if (booting) return <Loading />;

  // Karşılama ekranı: sahip için sunucudaki setupCompleted (cihaz değişse de kurulum bitmişse gösterilmez),
  // çalışan için yalnız cihaz bayrağı. Alan gelmezse (eski sunucu) ikisi de cihaz bayrağına düşer.
  const shouldSkipWelcome = welcomeSeen === true || (session?.role === 'OWNER' && session.setupCompleted === true);

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme(colors, scheme === 'dark')} linking={inviteLinking}>
      {session ? (
        // key: hesap değişince tüm ekranlar sıfırdan kurulur (önceki hesabın verisi ekranda kalmaz)
        <Stack.Navigator key={session.staffId} screenOptions={{ ...header, animation: 'slide_from_right' }} initialRouteName={shouldSkipWelcome ? 'Tabs' : 'Welcome'}>
          <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="Setup" component={SetupScreen} options={{ title: 'İşletmeni hazırla' }} />
          <Stack.Screen name="Preview" component={PreviewScreen} options={{ title: 'İşletme profili' }} />
          <Stack.Screen name="ManualAppointment" component={ManualAppointmentScreen} options={{ title: 'Elle randevu ekle' }} />
          <Stack.Screen name="Qr" component={QrScreen} options={{ title: 'QR kod ve link' }} />
          <Stack.Screen name="Stats" component={StatsScreen} options={{ title: 'İstatistikler' }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Bildirimler' }} />
          <Stack.Screen name="BusinessProfile" component={BusinessProfileScreen} options={{ title: 'İşletme profili' }} />
          <Stack.Screen name="BusinessHours" component={BusinessHoursScreen} options={{ title: 'Çalışma saatleri' }} />
          <Stack.Screen name="Services" component={ServicesScreen} options={{ title: 'Hizmetler' }} />
          <Stack.Screen name="Works" component={WorksScreen} options={{ title: 'Gönderiler' }} />
          <Stack.Screen name="Staff" component={StaffScreen} options={{ title: 'Çalışanlar' }} />
          <Stack.Screen name="MyProfile" component={MyProfileScreen} options={{ title: 'Profilim' }} />
          <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} options={{ title: 'Hesabı sil' }} />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Auth" component={AuthScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <Stack.Screen name="Join" component={JoinScreen} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}
