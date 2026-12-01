import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

import { PasswordField } from '../../components/PasswordField';
import { Button, Field, Screen } from '../../components/ui';
import { radius, spacing } from '../../core/theme';
import { CONFIRM_WORD, useDeleteAccount } from '../../viewmodels/useDeleteAccount';
import { makeStyles, useTheme } from '../../context/ThemeContext';

/**
 * Hesap silme (Google Play / App Store ve KVKK gereği uygulama içinden yapılabilmeli).
 * Çalışan: kişisel bilgileri silinir, hesabı kapanır. Sahip: işletme bütünüyle silinir.
 */
export function DeleteAccountScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const { isOwner, password, setPassword, word, setWord, busy, error, ready, wordOk, remove, removeWith, google, apple } = useDeleteAccount();

  const lost = isOwner
    ? [
        'İşletme sayfan ve QR kodun (müşteriler artık açamaz)',
        'Bütün randevular ve müşteri bilgileri',
        'Hizmetler, fiyatlar ve çalışma saatleri',
        'Çalışanların hesapları',
        'Yüklediğin bütün fotoğraf ve videolar',
      ]
    : ['Adın, e-postan ve telefonun', 'Profil fotoğrafın ve çalışmaların', 'Bu işletmeye girişin'];

  return (
    <Screen
      footer={<Button label="Hesabımı kalıcı olarak sil" icon="trash-outline" variant="danger" onPress={remove} loading={busy} disabled={!ready} />}
    >
      <View style={s.warn}>
        <Ionicons name="warning-outline" size={22} color={colors.danger} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[typography.subtitle, { color: colors.danger }]}>Bu işlem geri alınamaz</Text>
          <Text style={typography.caption}>Silinen bilgiler geri getirilemez.</Text>
        </View>
      </View>

      <Text style={typography.subtitle}>Silinecekler</Text>
      <View style={{ gap: spacing.sm }}>
        {lost.map((x) => (
          <View key={x} style={s.item}>
            <Ionicons name="close-circle" size={18} color={colors.danger} />
            <Text style={[typography.body, { flex: 1 }]}>{x}</Text>
          </View>
        ))}
      </View>
      {!isOwner ? (
        <Text style={typography.caption}>Geçmiş randevular işletmenin kaydı olduğu için kalır; orada adın yerine “Eski çalışan” görünür.</Text>
      ) : null}

      {isOwner ? (
        <Field
          label={`Onay için ${CONFIRM_WORD} yaz`}
          value={word}
          onChangeText={setWord}
          autoCapitalize="characters"
          placeholder={CONFIRM_WORD}
        />
      ) : null}
      <PasswordField label="Şifren" value={password} onChangeText={setPassword} strength={false} error={error} />
      {google || apple ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={typography.caption}>Google ya da Apple ile giriş yaptıysan şifre yerine hesabınla onayla:</Text>
          {google ? (
            <Button label="Google ile onayla ve sil" icon="logo-google" variant="secondary" onPress={() => removeWith('GOOGLE')} disabled={!wordOk || busy} />
          ) : null}
          {apple ? (
            <Button label="Apple ile onayla ve sil" icon="logo-apple" variant="secondary" onPress={() => removeWith('APPLE')} disabled={!wordOk || busy} />
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  warn: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.dangerSoft, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'flex-start' },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
}));
