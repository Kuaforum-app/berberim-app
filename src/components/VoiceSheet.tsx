import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { spacing } from '../core/theme';
import { useVoiceInput } from '../viewmodels/useVoiceInput';
import { Sheet } from './ui';
import { VoiceExamples } from './VoiceExamples';

/**
 * Bugün ekranındaki sesle randevu penceresi.
 *
 * <b>Neden pencere:</b> Dinleme artık mikrofon düğmesine basınca başlamıyor; önce örneklerin
 * göründüğü bir pencere açılıyor, kullanıcı penceredeki büyük düğmeye basıp konuşuyor. Cümle
 * anlaşılınca pencere kapanır ve cümle forma dolu gelir (kayıt YAPILMAZ, kullanıcı onaylar).
 */
export function VoiceSheet({
  visible,
  onClose,
  onResult,
}: {
  visible: boolean;
  onClose: () => void;
  onResult: (text: string) => void;
}) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  // Cümle anlaşılınca önce pencere kapanır, sonra cümle forma taşınır.
  const voice = useVoiceInput((text) => {
    onClose();
    onResult(text);
  });

  // Pencere kapanırken dinleme açık kalmasın.
  const close = () => {
    if (voice.listening) voice.stop();
    onClose();
  };

  const durum = voice.listening
    ? voice.transcript || 'Dinliyorum…'
    : voice.missed
      ? 'Anlaşılamadı, tekrar dene.'
      : '';

  return (
    <Sheet visible={visible} title="Sesle randevu" onClose={close}>
      <Text style={typography.caption}>Düğmeye bas, randevuyu söyle; form dolu açılır, sen onaylarsın.</Text>
      <VoiceExamples />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={voice.listening ? 'Dinlemeyi bitir' : 'Konuşmaya başla'}
        onPress={voice.listening ? voice.stop : voice.start}
        style={({ pressed }) => [s.mic, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name={voice.listening ? 'stop' : 'mic'} size={32} color={colors.onBrand} />
      </Pressable>
      <Text style={[typography.subtitle, s.center]}>{voice.listening ? 'Bitirdim' : 'Konuşmaya başla'}</Text>
      <Text
        style={[
          typography.caption,
          s.status,
          voice.listening && voice.transcript ? s.italic : null,
          !voice.listening && voice.missed ? { color: colors.danger } : null,
        ]}
        accessibilityLiveRegion="polite"
      >
        {durum}
      </Text>
    </Sheet>
  );
}

const useStyles = makeStyles((colors) => ({
  mic: {
    backgroundColor: colors.brand2,
    width: 72,
    height: 72,
    borderRadius: 36,
    alignSelf: 'center',
    marginTop: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center', marginTop: spacing.sm },
  status: { minHeight: 40, textAlign: 'center', marginTop: spacing.sm },
  italic: { fontStyle: 'italic' },
}));
