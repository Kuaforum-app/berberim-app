import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastHost } from './src/components/Toast';
import { BadgeProvider } from './src/context/BadgeContext';
import { SessionProvider } from './src/context/SessionContext';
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

export default function App() {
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
      <SessionProvider>
        <BadgeProvider>
          <RootNavigator />
          <ToastHost />
          <StatusBar style="dark" />
        </BadgeProvider>
      </SessionProvider>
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
