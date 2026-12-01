import * as Notifications from 'expo-notifications';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Linking, Platform } from 'react-native';

/** Bildirim izni kapalı mı? Ekran her açıldığında yeniden bakar (kullanıcı ayarlardan açıp dönebilir). */
export function usePushPermission() {
  const [denied, setDenied] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      let active = true;
      Notifications.getPermissionsAsync()
        .then((p) => {
          if (active) setDenied(!p.granted);
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );

  const openSettings = () => {
    void Linking.openSettings();
  };

  return { denied, openSettings };
}
