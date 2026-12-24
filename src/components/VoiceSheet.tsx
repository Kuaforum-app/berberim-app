import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View, Animated } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { spacing } from '../core/theme';
import { SHOW_PLANS } from '../core/config';
import { useVoiceInput } from '../viewmodels/useVoiceInput';
import { usePlan } from '../viewmodels/usePlan';
import { useNavigation } from '@react-navigation/native';
import { useSession } from '../context/SessionContext';
import { Button, Sheet } from './ui';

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
  const plan = usePlan();
  const nav = useNavigation<any>();
  const { isOwner } = useSession();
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

  // Mikrofon etrafında yumuşak bakır nabız halkası.
  const haloAnim = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (voice.listening) {
      haloAnim.setValue(0);
      Animated.loop(
        Animated.timing(haloAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        })
      ).start();
    } else {
      haloAnim.stopAnimation();
    }
  }, [voice.listening, haloAnim]);

  const haloStyle = {
    transform: [
      { scale: haloAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.4] }) },
    ],
    opacity: haloAnim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] }),
  };

  if (plan.ready && !plan.voiceAllowed) {
    return (
      <Sheet visible={visible} title="Sesle randevu" onClose={close}>
        <Text style={s.hint}>
          {SHOW_PLANS ? 'Sesle randevu Pro pakette. Randevuyu elle ekleyebilirsin.' : 'Sesle randevu bu hesapta kapalı. Randevuyu elle ekleyebilirsin.'}
        </Text>
        {SHOW_PLANS && isOwner ? (
          <Button
            label="Paketleri gör"
            icon="ribbon-outline"
            onPress={() => {
              onClose();
              nav.navigate('Plan');
            }}
          />
        ) : null}
      </Sheet>
    );
  }

  return (
    <Sheet visible={visible} title="Sesle randevu" onClose={close}>
      <Text style={s.hint}>Düğmeye bas, randevuyu söyle; form dolu açılır, sen onaylarsın.</Text>
      <VoiceExamples />
      <View style={s.micContainer}>
        <Animated.View style={[s.halo, haloStyle]} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={voice.listening ? 'Dinlemeyi bitir' : 'Konuşmaya başla'}
          onPress={voice.listening ? voice.stop : voice.start}
          style={({ pressed }) => [s.mic, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name={voice.listening ? 'stop' : 'mic'} size={32} color={colors.onBrand} />
        </Pressable>
      </View>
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

const useStyles = makeStyles((colors, { typography }) => ({
  hint: {
    ...typography.caption,
    textAlign: 'center',
    color: colors.muted,
    marginBottom: spacing.md,
  },
  micContainer: {
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  halo: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.brand2,
  },
  mic: {
    backgroundColor: colors.brand2,
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  center: { textAlign: 'center', marginTop: spacing.xs },
  status: { minHeight: 40, textAlign: 'center', marginTop: spacing.sm },
  italic: { fontStyle: 'italic' },
}));
