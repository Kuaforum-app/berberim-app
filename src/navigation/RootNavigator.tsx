import { Ionicons } from '@expo/vector-icons';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Linking from 'expo-linking';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MenuButton, MenuDrawerProvider } from '../components/MenuDrawer';
import { Loading } from '../components/ui';
import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { getFlag, welcomeKey } from '../core/storage/prefs';
import { colors, shadow } from '../core/theme';
import { usePushNotifications } from '../viewmodels/usePushNotifications';
import { navigationRef } from './navigationRef';
import { AuthScreen } from '../views/auth/AuthScreen';
import { ForgotPasswordScreen } from '../views/auth/ForgotPasswordScreen';
import { JoinScreen } from '../views/auth/JoinScreen';
import { CalendarScreen } from '../views/calendar/CalendarScreen';
import { BlockTimeScreen } from '../views/manual/BlockTimeScreen';
import { ManualAppointmentScreen } from '../views/manual/ManualAppointmentScreen';
import { BusinessProfileScreen } from '../views/menu/BusinessProfileScreen';
import { DeleteAccountScreen } from '../views/menu/DeleteAccountScreen';
import { MyProfileScreen } from '../views/menu/MyProfileScreen';
import { QrScreen } from '../views/menu/QrScreen';
import { ServicesScreen } from '../views/menu/ServicesScreen';
import { StaffScreen } from '../views/menu/StaffScreen';
import { PreviewScreen } from '../views/onboarding/PreviewScreen';
import { SetupScreen } from '../views/onboarding/SetupScreen';
import { WelcomeScreen } from '../views/onboarding/WelcomeScreen';
import { RequestsScreen } from '../views/requests/RequestsScreen';
import { TodayScreen } from '../views/today/TodayScreen';

const Tab = createBottomTabNavigator();

/** Davet linki uygulamada açılırsa (berberim://davet/K7M-42P) giriş yapılmamışken katılım ekranı kod hazır açılır. */
const inviteLinking = {
  prefixes: [Linking.createURL('/'), 'berberim://'],
  config: { screens: { Auth: '', Join: 'davet/:code' } },
};
const Stack = createNativeStackNavigator();

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.cream, primary: colors.green, card: colors.white, text: colors.ink, border: colors.border } };
const header = { headerStyle: { backgroundColor: colors.cream }, headerShadowVisible: false, headerTitleStyle: { fontWeight: '800' as const, color: colors.ink }, headerTintColor: colors.green, headerBackTitle: 'Geri' };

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
  return (
    <Pressable onPress={onPress} style={qr.wrap} accessibilityRole="button" accessibilityLabel="Hızlı QR kod">
      <View style={[qr.circle, selected && { backgroundColor: colors.greenDark }]}>
        <Ionicons name="qr-code" size={26} color={colors.white} />
      </View>
    </Pressable>
  );
}

const qr = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    borderWidth: 4,
    borderColor: colors.white,
    ...shadow,
  },
});

function Tabs() {
  const { pending } = useBadge();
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
      <Tab.Screen name="Requests" component={RequestsScreen} options={{ title: 'İstekler', tabBarBadge: pending > 0 ? pending : undefined, tabBarBadgeStyle: { backgroundColor: colors.warning } }} />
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
  if (loading || (session && welcomeSeen === null)) return <Loading />;
  return (
    <NavigationContainer ref={navigationRef} theme={theme} linking={inviteLinking}>
      {session ? (
        // key: hesap değişince tüm ekranlar sıfırdan kurulur (önceki hesabın verisi ekranda kalmaz)
        <Stack.Navigator key={session.staffId} screenOptions={{ ...header, animation: 'slide_from_right' }} initialRouteName={welcomeSeen ? 'Tabs' : 'Welcome'}>
          <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="Setup" component={SetupScreen} options={{ title: 'İşletmeni hazırla' }} />
          <Stack.Screen name="Preview" component={PreviewScreen} options={{ title: 'İşletme profili' }} />
          <Stack.Screen name="ManualAppointment" component={ManualAppointmentScreen} options={{ title: 'Elle randevu ekle' }} />
          <Stack.Screen name="BlockTime" component={BlockTimeScreen} options={{ title: 'Saat blokla' }} />
          <Stack.Screen name="Qr" component={QrScreen} options={{ title: 'QR kod ve link' }} />
          <Stack.Screen name="BusinessProfile" component={BusinessProfileScreen} options={{ title: 'İşletme profili' }} />
          <Stack.Screen name="Services" component={ServicesScreen} options={{ title: 'Hizmetler' }} />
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
