import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastHost } from './src/components/Toast';
import { BadgeProvider } from './src/context/BadgeContext';
import { SessionProvider } from './src/context/SessionContext';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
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
