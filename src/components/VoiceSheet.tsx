import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { useSession } from '../context/SessionContext';
import { makeStyles } from '../context/ThemeContext';
import { SHOW_PLANS } from '../core/config';
import { useReducedMotion } from '../core/reducedMotion';
import { radius, spacing } from '../core/theme';
import { usePlan } from '../viewmodels/usePlan';
import { useVoiceInput } from '../viewmodels/useVoiceInput';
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
  const s = useStyles();
  const plan = usePlan();
  const nav = useNavigation<any>();
  const { isOwner } = useSession();
  const reduced = useReducedMotion();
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

  // Mikrofon etrafında yumuşak gül altın nabız halkası.
  const haloAnim = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (reduced || !voice.listening) {
      haloAnim.stopAnimation();
      haloAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(haloAnim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [voice.listening, haloAnim, reduced]);

  const haloStyle = {
    transform: [{ scale: haloAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.45] }) }],
    opacity: haloAnim.interpolate({ inputRange: [0, 1], outputRange: [0.42, 0] }),
  };

  if (plan.ready && !plan.voiceAllowed) {
    return (
      <Sheet visible={visible} title="Sesle randevu" onClose={close}>
        <Text style={s.hint}>
          {SHOW_PLANS
            ? 'Sesle randevu Pro pakette. Randevuyu elle ekleyebilirsin.'
            : 'Sesle randevu bu hesapta kapalı. Randevuyu elle ekleyebilirsin.'}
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

  const missed = !voice.listening && voice.missed;

  return (
    <Sheet visible={visible} title="Sesle randevu" onClose={close}>
      <Text style={s.hint}>Düğmeye bas, randevuyu söyle; form dolu açılır, sen onaylarsın.</Text>
      <VoiceExamples />
      <View style={s.stage}>
        <View style={s.stagePill}>
          {voice.listening ? <View style={s.stageDot} /> : null}
          <Text style={s.stagePillText}>
            {voice.listening ? 'Dinliyorum…' : 'Sesle eklemeye hazır'}
          </Text>
        </View>
        <View style={s.micContainer}>
          {voice.listening && !reduced ? <Animated.View style={[s.halo, haloStyle]} /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={voice.listening ? 'Dinlemeyi bitir' : 'Konuşmaya başla'}
            onPress={voice.listening ? voice.stop : voice.start}
            style={({ pressed }) => [s.mic, pressed && { opacity: 0.85 }]}
          >
            <Ionicons name={voice.listening ? 'stop' : 'mic'} size={32} color="#241915" />
          </Pressable>
        </View>
        <Text style={s.stageAction}>
          {voice.listening ? 'Bitirdim' : 'Konuşmaya başla'}
        </Text>
        <Text
          style={[s.stageTranscript, missed && s.stageError]}
          accessibilityLiveRegion="polite"
        >
          {voice.listening && voice.transcript
            ? `"${voice.transcript}"`
            : missed
              ? 'Anlaşılamadı, tekrar dene.'
              : ''}
        </Text>
      </View>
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
  stage: {
    backgroundColor: '#241915',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(236, 188, 159, 0.28)',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  stagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ECBC9F',
  },
  stagePillText: {
    ...typography.caption,
    color: '#ECBC9F',
  },
  micContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  halo: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#ECBC9F',
  },
  mic: {
    backgroundColor: '#ECBC9F',
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  stageAction: {
    ...typography.subtitle,
    color: '#FBF3EE',
    textAlign: 'center',
  },
  stageTranscript: {
    ...typography.caption,
    color: '#ECBC9F',
    fontStyle: 'italic',
    textAlign: 'center',
    minHeight: 20,
  },
  stageError: {
    color: '#FF9A8A',
    fontStyle: 'normal',
  },
}));
