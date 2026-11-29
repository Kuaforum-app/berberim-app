import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useLayoutEffect } from 'react';
import { View } from 'react-native';

import { ProfilePreview } from '../../components/ProfilePreview';
import { Button, Screen } from '../../components/ui';
import { spacing } from '../../core/theme';

/**
 * İşletme profili (Profil sekmesi ve Menü): işletmenin kendi profili + "Profili düzenle".
 * Kurulum sihirbazı da son adımında aynı önizlemeyi (ProfilePreview) kullanır.
 */
export function PreviewScreen({ view = true }: { view?: boolean }) {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const fromMenu = route.params?.mode === 'view';
  useLayoutEffect(() => {
    if (fromMenu) nav.setOptions({ title: 'İşletme profili' });
  }, [nav, fromMenu]);

  return (
    <Screen
      footer={
        <View style={{ gap: spacing.sm }}>
          <Button label="Profili düzenle" icon="create-outline" onPress={() => nav.navigate('BusinessProfile')} />
        </View>
      }
    >
      {view ? <ProfilePreview
          onEdit={{
            info: () => nav.navigate('BusinessProfile'),
            hours: () => nav.navigate('BusinessHours'),
            services: () => nav.navigate('Services'),
            staff: () => nav.navigate('Staff'),
            media: () => nav.navigate('Works'),
          }}
        /> : null}
    </Screen>
  );
}
