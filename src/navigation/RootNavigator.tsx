import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Linking from 'expo-linking';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import { FloatingTabBar } from './FloatingTabBar';

import { MenuButton, MenuDrawerProvider } from '../components/MenuDrawer';
import { Loading } from '../components/ui';
import { useBadge } from '../context/BadgeContext';
import { useSession } from '../context/SessionContext';
import { getFlag, welcomeKey } from '../core/storage/prefs';
import { useTheme } from '../context/ThemeContext';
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
import { CustomerDetailScreen } from '../views/menu/CustomerDetailScreen';
import { CustomersScreen } from '../views/menu/CustomersScreen';
import { SessionPackageDetailScreen } from '../views/menu/SessionPackageDetailScreen';
import { SessionPackagesScreen } from '../views/menu/SessionPackagesScreen';
import { CashScreen } from '../views/menu/CashScreen';
import { ReviewsScreen } from '../views/menu/ReviewsScreen';
import { AnnouncementsScreen } from '../views/menu/AnnouncementsScreen';
import { AnnouncementDetailScreen } from '../views/menu/AnnouncementDetailScreen';
import { DeleteAccountScreen } from '../views/menu/DeleteAccountScreen';
import { MyProfileScreen } from '../views/menu/MyProfileScreen';
import { QrScreen } from '../views/menu/QrScreen';
import { StatsScreen } from '../views/menu/StatsScreen';
import { PlanScreen } from '../views/menu/PlanScreen';
import { NotificationsScreen } from '../views/menu/NotificationsScreen';
import { WorksScreen } from '../views/menu/WorksScreen';
import { ServicesScreen } from '../views/menu/ServicesScreen';
import { StaffScreen } from '../views/menu/StaffScreen';
import { PreviewScreen } from '../views/onboarding/PreviewScreen';
import { SetupScreen } from '../views/onboarding/SetupScreen';
import { VerifyEmailScreen } from '../views/auth/VerifyEmailScreen';
import { WelcomeScreen } from '../views/onboarding/WelcomeScreen';
import { RequestsScreen } from '../views/requests/RequestsScreen';
import { TodayScreen } from '../views/today/TodayScreen';

const Tab = createBottomTabNavigator();

/** Davet linki (hadibakima://davet/K7M-42P) ve Android widget bağlantısı (hadibakima://today). */
const inviteLinking = {
  prefixes: [Linking.createURL('/'), 'hadibakima://', 'berberim://'],
  config: {
    screens: {
      Auth: '',
      Join: 'davet/:code',
      Tabs: {
        screens: {
          Today: 'today',
        },
      },
    },
  },
};
const Stack = createNativeStackNavigator();

const navTheme = (colors: Palette, dark: boolean) => {
  const base = dark ? DarkTheme : DefaultTheme;
  return { ...base, colors: { ...base.colors, background: colors.cream, primary: colors.green, card: colors.surface, text: colors.ink, border: colors.border } };
};
const makeHeader = (colors: Palette) => ({ headerStyle: { backgroundColor: colors.cream }, headerShadowVisible: false, headerTitleStyle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink }, headerTintColor: colors.green, headerBackTitle: 'Geri' });

/** Profil sekmesi: sahip için işletme profili (görüntüle + düzenle), çalışan için kendi profili. */
function ProfileTab() {
  const { isOwner } = useSession();
  return isOwner ? <PreviewScreen view /> : <MyProfileScreen />;
}

function Tabs() {
  const { pending } = useBadge();
  const { colors } = useTheme();
  const header = makeHeader(colors);
  return (
    <MenuDrawerProvider>
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        ...header,
        // Menü sağ üstte: ☰ ile sağdan açılan çekmece
        headerRight: () => (
          <View style={{ marginRight: 12 }}>
            <MenuButton />
          </View>
        ),
      }}
    >
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: 'Bugün', headerShown: false }} />
      <Tab.Screen name="Requests" component={RequestsScreen} options={{ title: 'İstekler', tabBarBadge: pending > 0 ? pending : undefined }} />
      <Tab.Screen name="QuickQr" component={QrScreen} options={{ title: 'QR' }} />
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
      {session && !session.emailVerified ? (
        // Kayıttan sonra önce e-posta doğrulanır; doğrulanınca aşağıdaki normal akış açılır
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
        </Stack.Navigator>
      ) : session ? (
        // key: hesap değişince tüm ekranlar sıfırdan kurulur (önceki hesabın verisi ekranda kalmaz)
        <Stack.Navigator key={session.staffId} screenOptions={{ ...header, animation: 'slide_from_right' }} initialRouteName={shouldSkipWelcome ? 'Tabs' : 'Welcome'}>
          <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="Setup" component={SetupScreen} options={{ title: 'İşletmeni hazırla' }} />
          <Stack.Screen name="Preview" component={PreviewScreen} options={{ title: 'İşletme profili' }} />
          <Stack.Screen name="ManualAppointment" component={ManualAppointmentScreen} options={{ title: 'Elle randevu ekle' }} />
          <Stack.Screen name="Qr" component={QrScreen} options={{ title: 'QR kod ve link' }} />
          <Stack.Screen name="Stats" component={StatsScreen} options={{ title: 'İstatistikler' }} />
          <Stack.Screen name="Plan" component={PlanScreen} options={{ title: 'Paketim' }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Bildirimler' }} />
          <Stack.Screen name="BusinessProfile" component={BusinessProfileScreen} options={{ title: 'İşletme profili' }} />
          <Stack.Screen name="BusinessHours" component={BusinessHoursScreen} options={{ title: 'Çalışma saatleri' }} />
          <Stack.Screen name="Services" component={ServicesScreen} options={{ title: 'Hizmetler' }} />
          <Stack.Screen name="Works" component={WorksScreen} options={{ title: 'Gönderiler' }} />
          <Stack.Screen name="Staff" component={StaffScreen} options={{ title: 'Personel' }} />
          <Stack.Screen name="Customers" component={CustomersScreen} options={{ title: 'Müşteriler' }} />
          <Stack.Screen name="CustomerDetail" component={CustomerDetailScreen} options={{ title: 'Müşteri' }} />
          <Stack.Screen name="SessionPackages" component={SessionPackagesScreen} options={{ title: 'Seans paketleri' }} />
          <Stack.Screen name="SessionPackageDetail" component={SessionPackageDetailScreen} options={{ title: 'Seans paketi' }} />
          <Stack.Screen name="Cash" component={CashScreen} options={{ title: 'Kasa' }} />
          <Stack.Screen name="Reviews" component={ReviewsScreen} options={{ title: 'Değerlendirmeler' }} />
          <Stack.Screen name="Announcements" component={AnnouncementsScreen} options={{ title: 'Toplu duyuru' }} />
          <Stack.Screen name="AnnouncementDetail" component={AnnouncementDetailScreen} options={{ title: 'Duyuru detayı' }} />
          <Stack.Screen name="MyProfile" component={MyProfileScreen} options={{ title: 'Kişisel bilgilerim' }} />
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
