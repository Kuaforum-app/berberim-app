import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeStyles, useTheme } from '../context/ThemeContext';
import { radius, spacing } from '../core/theme';
import { useSession } from '../context/SessionContext';
import { useSetup, useSetupHidden } from '../viewmodels/useSetup';
import { FadeIn, ProgressBar } from './FadeIn';
import { Gradient } from './Gradient';

/**
 * "Bugün" ekranında: kurulum bitene kadar sahibe kalan adımları hatırlatır. Sunucu kurulumu bitmiş
 * sayıyorsa (adres + aktif hizmet; hesaba ait, cihazdan bağımsız) hiç görünmez; telefon değişse ya da
 * uygulama yeniden kurulsa da geri gelmez. Logo ve fotoğraf eksikleri Profil'den tamamlanır.
 */
export function SetupCard() {
  const { isOwner, session } = useSession();
  const { hidden, hide } = useSetupHidden();
  if (!isOwner || session?.setupCompleted === true || hidden !== false) return null;
  return <SetupCardInner onHide={hide} />;
}

function SetupCardInner({ onHide }: { onHide: () => void }) {
  const nav = useNavigation<any>();
  const vm = useSetup();
  if (!vm.data || vm.complete) return null;
  return (
    <SlimProgressCard
      icon="rocket-outline"
      title="İşletmeni hazırla"
      done={vm.doneCount}
      total={vm.total}
      subtitle={vm.next ? `Sıradaki: ${vm.next.title}` : 'Neredeyse bitti'}
      onPress={() => nav.navigate('Setup')}
      onHide={onHide}
    />
  );
}

/**
 * Kurulum bittikten sonra profil eksiklerini gösterir (logo, hakkında, fiyat, fotoğraf).
 * "İşletmeni hazırla" kartıyla aynı ince kart; dokununca profil önizlemesine gider.
 */
export function ProfileHintCard({ gaps, total, onPress, onHide }: { gaps: { label: string }[]; total: number; onPress: () => void; onHide: () => void }) {
  return (
    <SlimProgressCard
      icon="sparkles-outline"
      title="Profilini tamamla"
      done={total - gaps.length}
      total={total}
      subtitle={gaps.length ? `Eksik: ${gaps.map((g) => g.label).join(', ')}` : 'Neredeyse bitti'}
      onPress={onPress}
      onHide={onHide}
    />
  );
}

/** Bugün'deki iki ilerleme kartının ortak görünümü: tek satır başlık + sayaç, alt satır, ✕, ince çubuk. */
function SlimProgressCard({ icon, title, done, total, subtitle, onPress, onHide }: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  done: number;
  total: number;
  subtitle: string;
  onPress: () => void;
  onHide: () => void;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <FadeIn>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.92 }}>
        <Gradient style={s.slim}>
          <View style={s.row}>
            <View style={s.slimIcon}>
              <Ionicons name={icon} size={17} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.slimTitle} numberOfLines={1}>
                {title} · {done}/{total}
              </Text>
              <Text style={{ color: colors.accent, fontSize: 12 }} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Gizle" onPress={onHide} hitSlop={10}>
              <Ionicons name="close" size={18} color={colors.accent} />
            </Pressable>
          </View>
          <ProgressBar value={total ? done / total : 0} color={colors.white} track="rgba(255,255,255,0.22)" height={3} />
        </Gradient>
      </Pressable>
    </FadeIn>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  slim: { borderRadius: radius.lg, overflow: 'hidden', paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, gap: spacing.sm },
  slimIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  slimTitle: { color: colors.white, fontSize: 14, fontWeight: '700' },
}));
