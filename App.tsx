import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from './src/components/ErrorBoundary';
import { initSentry } from './src/core/sentry';
import { ToastHost } from './src/components/Toast';
import { DialogHost } from './src/components/DialogHost';
import { BadgeProvider } from './src/context/BadgeContext';
import { SessionProvider } from './src/context/SessionContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';

// Açılış ekranı oturum okunana kadar kalsın (aksi hâlde koyu temada önce açık renkli boş ekran parlıyordu).
initSentry();
SplashScreen.preventAutoHideAsync().catch(() => {});
import { API_BASE_URL, CONFIG_ERROR } from './src/core/config';
import { colors, typography } from './src/core/theme';
import { RootNavigator } from './src/navigation/RootNavigator';

/**
 * Sunucu adresi geçersizse uygulamayı açıp her ekranı boş göstermek yerine sorunu adıyla söyle:
 * bu ekran olmadan kullanıcı "uygulama bozuk" sanıyordu (yer tutucu adresle alınan APK).
 */
function ConfigErrorScreen({ message }: { message: string }) {
  return (
    <View style={styles.errorRoot}>
      <Text style={styles.errorTitle}>Sunucuya bağlanamıyor</Text>
      <Text style={styles.errorText}>{message}</Text>
      <Text style={styles.errorHint}>
        Bu bir kurulum hatasıdır, cihazında bir sorun yok. Uygulamayı hazırlayan kişiye bu ekranı göster.
      </Text>
      <Text style={styles.errorTechnical}>Adres: {API_BASE_URL}</Text>
    </View>
  );
}

/** Durum çubuğu yazıları: açık modda koyu, koyu modda açık. */
function ThemedStatusBar() {
  const { scheme } = useTheme();
  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;
}

export default function App() {
  // Başlık yazı tipleri. Yüklenmesi beklenmez: yüklenene kadar sistem yazısı görünür, sonra yenisine geçer.
  // Başlıklar Bodoni Moda (18 Ara 2026, web ile aynı); Playfair yalnız "HadiBakıma" logo yazısında kaldı.
  useFonts({
    BodoniModa_700Bold: require('./assets/fonts/BodoniModa_700Bold.ttf'),
    BodoniModa_600SemiBold: require('./assets/fonts/BodoniModa_600SemiBold.ttf'),
    PlayfairDisplay_700Bold: require('./assets/fonts/PlayfairDisplay_700Bold.ttf'),
  });

  // Açılış ekranını RootNavigator oturum hazır olunca kapatır. Güvence: bir şey takılırsa 4 sn sonra yine kapat
  // (kendiliğinden kapanmadığında uygulama arkada çalışıp ekran siyah kalıyordu).
  useEffect(() => {
    if (CONFIG_ERROR) SplashScreen.hideAsync().catch(() => {});
    const t = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 4000);
    return () => clearTimeout(t);
  }, []);

  if (CONFIG_ERROR) {
    return (
      <SafeAreaProvider>
        <ConfigErrorScreen message={CONFIG_ERROR} />
        <StatusBar style="dark" />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <ThemeProvider>
          <SessionProvider>
            <BadgeProvider>
              <RootNavigator />
              <ToastHost />
              <DialogHost />
              <ThemedStatusBar />
            </BadgeProvider>
          </SessionProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  errorRoot: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.cream,
  },
  errorTitle: {
    ...typography.title,
    marginBottom: 12,
  },
  errorText: {
    ...typography.body,
    marginBottom: 16,
  },
  errorHint: {
    ...typography.caption,
    marginBottom: 20,
  },
  errorTechnical: {
    fontSize: 12,
    color: colors.muted,
  },
});
