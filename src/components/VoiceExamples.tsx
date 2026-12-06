import React from 'react';
import { Text, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';

/**
 * Sesle randevu örnekleri: "neler söyleyebilirim" listesi.
 *
 * <b>Neden ortak:</b> Aynı örnekler hem elle randevu ekranındaki yardım kutusunda hem de Bugün
 * ekranındaki sesle randevu penceresinde görünür; metin iki yerde ayrışmasın diye tek yerde durur.
 */
export function VoiceExamples() {
  const { typography } = useTheme();
  const s = useStyles();
  return (
    <View style={s.helpBox}>
      <Text style={typography.caption}>• Yarın saat 3’te Ahmet Yılmaz, saç sakal</Text>
      <Text style={typography.caption}>• Cuma 10 buçukta Mehmet’e Zeynep Kaya, boya</Text>
      <Text style={typography.caption}>• Bugün akşam 7’de Can Öztürk sakal, 0532 123 45 67</Text>
      <Text style={typography.caption}>• 15 Aralık sabah 9’da cilt bakımı</Text>
      <Text style={[typography.caption, s.helpHint]}>
        Gün, saat, hizmet, müşteri adı ve telefon söyleyebilirsin. Personel için adın sonuna -e ekle (Mehmet’e).
      </Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  helpBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  helpHint: { color: colors.muted },
}));
