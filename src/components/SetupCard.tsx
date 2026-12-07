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
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const vm = useSetup();
  if (!vm.data || vm.complete) return null;
  return (
    <FadeIn>
      <Pressable accessibilityRole="button" onPress={() => nav.navigate('Setup')} style={({ pressed }) => pressed && { opacity: 0.92 }}>
        <Gradient style={s.card}>
        <View style={s.row}>
          <View style={s.icon}>
            <Ionicons name="rocket-outline" size={22} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.subtitle, { color: colors.white }]}>İşletmeni hazırla</Text>
            <Text style={{ color: colors.accent, fontSize: 13 }}>
              {vm.next ? `Sıradaki: ${vm.next.title}` : 'Neredeyse bitti'}
            </Text>
          </View>
          <Text style={s.count}>
            {vm.doneCount}/{vm.total}
          </Text>
        </View>
        <ProgressBar value={vm.total ? vm.doneCount / vm.total : 0} color={colors.white} track="rgba(255,255,255,0.22)" height={6} />
        <Pressable accessibilityRole="button" onPress={onHide} hitSlop={8} style={{ alignSelf: 'flex-end' }}>
          <Text style={s.hide}>Gizle</Text>
        </Pressable>
        </Gradient>
      </Pressable>
    </FadeIn>
  );
}

/**
 * Kurulum bittikten sonra aynı görünümle profil eksiklerini gösterir (logo, hakkında, fiyat, fotoğraf).
 * İnce not satırı yerine "İşletmeni hazırla" kartının devamı gibi durur; dokununca profil önizlemesine gider.
 */
export function ProfileHintCard({ gaps, total, onPress, onHide }: { gaps: { label: string }[]; total: number; onPress: () => void; onHide: () => void }) {
  const { colors } = useTheme();
  const s = useStyles();
  const done = total - gaps.length;
  return (
    <FadeIn>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.92 }}>
        <Gradient style={s.slim}>
          <View style={s.row}>
            <View style={s.slimIcon}>
              <Ionicons name="sparkles-outline" size={17} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.slimTitle} numberOfLines={1}>
                Profilini tamamla · {done}/{total}
              </Text>
              <Text style={{ color: colors.accent, fontSize: 12 }} numberOfLines={1}>
                {gaps.length ? `Eksik: ${gaps.map((g) => g.label).join(', ')}` : 'Neredeyse bitti'}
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

const useStyles = makeStyles((colors, { typography }) => ({
  card: { borderRadius: radius.lg, overflow: 'hidden', padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  count: { ...typography.valueLg, color: colors.white },
  hide: { ...typography.eyebrow, color: colors.accent },
  slim: { borderRadius: radius.lg, overflow: 'hidden', paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, gap: spacing.sm },
  slimIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  slimTitle: { color: colors.white, fontSize: 14, fontWeight: '700' },
}));
