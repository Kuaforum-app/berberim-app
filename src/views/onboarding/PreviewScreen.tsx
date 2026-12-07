import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useLayoutEffect } from 'react';
import { KeyboardAvoidingView, Linking, Pressable, ScrollView, Text, View, Platform } from 'react-native';
import { openableWebUrl } from '../../core/config';
import { useBusinessLink } from '../../viewmodels/useBusinessLink';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfilePreview } from '../../components/ProfilePreview';
import { spacing, radius, fonts } from '../../core/theme';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { MenuButton } from '../../components/MenuDrawer';

/**
 * İşletme profili (Profil sekmesi ve Menü): işletmenin kendi profili + "Müşteri Gözünden Gör".
 * Kurulum sihirbazı da son adımında aynı önizlemeyi (ProfilePreview) kullanır.
 */
export function PreviewScreen({ view = true }: { view?: boolean }) {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const fromMenu = route.params?.mode === 'view';
  const { colors, typography } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const link = useBusinessLink();

  useLayoutEffect(() => {
    if (fromMenu) {
      nav.setOptions({ title: 'İşletme profili', headerShown: false });
    } else {
      nav.setOptions({ headerShown: false });
    }
  }, [nav, fromMenu]);

  const onEdit = {
    info: () => nav.navigate('BusinessProfile'),
    hours: () => nav.navigate('BusinessHours'),
    services: () => nav.navigate('Services'),
    staff: () => nav.navigate('Staff'),
    media: () => nav.navigate('Works'),
  };

  return (
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {/* Özel başlık: vitrin tasarımına uygun */}
      <View style={[s.header, { paddingTop: insets.top + spacing.sm }]}>
        <Text style={s.title}>Profil</Text>
        {/* Menü çekmecesi yalnız sekmelerin içinde var (Profil sekmesi); eskiden olmayan 'Menu' ekranına gidip hiçbir şey yapmıyordu */}
        {view ? (
          <View style={s.menuBtn}>
            <MenuButton />
          </View>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {view ? (
          <ProfilePreview onEdit={onEdit} />
        ) : null}

        {/* Alt eylem: Müşteri Gözünden Gör */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Müşteri gözünden gör"
          disabled={!link.url}
          onPress={() => {
            if (link.url) Linking.openURL(openableWebUrl(link.url));
          }}
          style={s.previewBtn}
        >
          <Text style={s.previewBtnText}>👁 Müşteri Gözünden Gör</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  flex: { flex: 1, backgroundColor: colors.cream },
  header: {
    paddingTop: 0, // safe area inset üst kısmı ScrollView'in üstüne eklenecek
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  title: {
    fontSize: 28,
    fontFamily: fonts.displaySemi,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  previewBtn: {
    backgroundColor: colors.brand2,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  previewBtnText: {
    color: colors.onBrand,
    fontWeight: '600',
    fontSize: 13,
  },
}));
