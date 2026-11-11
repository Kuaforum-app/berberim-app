import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { mediaUrl } from '../core/api/client';
import { radius, spacing } from '../core/theme';
import { makeStyles, useTheme } from '../context/ThemeContext';
import type { usePhotoSetup } from '../viewmodels/usePhotoSetup';
import { FadeIn } from './FadeIn';
import { Button } from './ui';

/**
 * İşletme fotoğrafları: üstte canlı önizleme (kapak + yuvarlak profil fotoğrafı), altında sırayla
 * 1) profil fotoğrafı 2) kapak 3) gönderiler. Hem kurulumda hem İşletme profili düzenlemede kullanılır.
 */
export function PhotoEditor({ vm }: { vm: ReturnType<typeof usePhotoSetup> }) {
  return (
    <>
      <CoverAvatarEditor vm={vm} />
      <WorksEditor vm={vm} />
    </>
  );
}

/** Canlı önizleme + 1) profil fotoğrafı 2) kapak fotoğrafı. */
export function CoverAvatarEditor({ vm }: { vm: ReturnType<typeof usePhotoSetup> }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const b = vm.business;
  if (!b) return null;
  const cover = mediaUrl(b.coverImageUrl);
  const avatar = mediaUrl(b.avatarUrl);
  return (
    <>
      {/* Canlı önizleme: kapağa ve yuvarlak fotoğrafa dokunarak da seçilebilir */}
      <FadeIn>
        <View style={s.preview}>
          <Pressable accessibilityRole="button" accessibilityLabel="Kapak fotoğrafı seç" onPress={vm.pickCover} style={[s.cover, { backgroundColor: b.coverColor ?? colors.ink }]}>
            {cover ? <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : (
              <View style={s.coverEmpty}>
                <Ionicons name="image-outline" size={22} color={colors.accent} />
                <Text style={{ color: colors.accent, fontWeight: '700' }}>Kapak fotoğrafı</Text>
              </View>
            )}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Profil fotoğrafı seç" onPress={vm.pickProfile} style={s.avatarRing}>
            {avatar ? <Image source={{ uri: avatar }} style={s.avatar} /> : (
              <View style={[s.avatar, s.avatarEmpty]}>
                <Ionicons name="camera-outline" size={26} color={colors.green} />
              </View>
            )}
          </Pressable>
          <Text style={[typography.heading, { textAlign: 'center', marginTop: spacing.sm }]}>{b.name}</Text>
          <Text style={[typography.caption, { textAlign: 'center', marginBottom: spacing.md }]}>Müşterinin göreceği sayfanın üstü</Text>
        </View>
      </FadeIn>

      {vm.busy ? (
        <View style={s.busy}>
          <ActivityIndicator color={colors.green} />
          <Text style={typography.caption}>Yükleniyor…</Text>
        </View>
      ) : null}

      {/* Profil ve kapak yan yana */}
      <FadeIn delay={80}>
        <View style={s.pair}>
          <PhotoTile
            done={vm.hasProfile}
            title="Profil fotoğrafı"
            text="Logon ya da senin fotoğrafın; yuvarlak görünür."
            onPress={vm.pickProfile}
            thumb={
              avatar ? <Image source={{ uri: avatar }} style={s.miniAvatar} /> : (
                <View style={[s.miniAvatar, s.avatarEmpty]}>
                  <Ionicons name="person-outline" size={22} color={colors.green} />
                </View>
              )
            }
          />
          <PhotoTile
            done={vm.hasCover}
            title="Kapak fotoğrafı"
            text="İşletmenin içi ya da vitrini; yatay seç."
            onPress={vm.pickCover}
            thumb={
              cover ? <Image source={{ uri: cover }} style={s.miniCover} resizeMode="cover" /> : (
                <View style={[s.miniCover, s.avatarEmpty]}>
                  <Ionicons name="image-outline" size={22} color={colors.green} />
                </View>
              )
            }
          />
        </View>
      </FadeIn>
    </>
  );
}

/** Gönderiler: işletme sayfasında görünecek fotoğraf ve videolar. */
export function WorksEditor({ vm, numbered = true }: { vm: ReturnType<typeof usePhotoSetup>; numbered?: boolean }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  if (!vm.business) return null;
  return (
    <>
      <FadeIn delay={200}>
        <View style={s.card}>
          <StepHead n={numbered ? 3 : 0} done={vm.works.length + vm.videos.length > 0} title="Gönderiler" />
          <Text style={typography.caption}>
            Yaptığın işlerden ve işletmenden paylaşmak istediğin fotoğraf ve kısa videolar (en az 3 öneririz). Müşteri işini görerek gelir. Bir seferde 10 dosyaya kadar seçebilirsin.
          </Text>
          <View style={s.grid}>
            <Pressable accessibilityRole="button" accessibilityLabel="Gönderi ekle" onPress={vm.addWorks} style={[s.tile, s.addTile]}>
              <Ionicons name="add" size={28} color={colors.green} />
              <Text style={{ color: colors.green, fontWeight: '700', fontSize: 12 }}>Ekle</Text>
            </Pressable>
            {[...vm.works.map((u) => ({ u, video: false })), ...vm.videos.map((u) => ({ u, video: true }))].map(({ u, video }) => (
              <View key={u} style={s.tile}>
                {video ? (
                  <View style={[StyleSheet.absoluteFill, s.video]}>
                    <Ionicons name="videocam" size={26} color={colors.accent} />
                  </View>
                ) : (
                  <Image source={{ uri: mediaUrl(u) }} style={StyleSheet.absoluteFill} />
                )}
                <Pressable accessibilityRole="button" onPress={() => vm.removeWork(u)} style={s.remove} hitSlop={8} accessibilityLabel="Gönderiyi sil">
                  <Ionicons name="close" size={14} color={colors.white} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      </FadeIn>
      {!numbered && vm.busy ? (
        <View style={s.busy}>
          <ActivityIndicator color={colors.green} />
          <Text style={typography.caption}>Yükleniyor…</Text>
        </View>
      ) : null}
    </>
  );
}

function StepHead({ n, done, title }: { n: number; done: boolean; title: string }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={[s.num, done && s.numDone]}>
        {done ? (
          <Ionicons name="checkmark" size={16} color={colors.onBrand} />
        ) : n > 0 ? (
          <Text style={s.numText}>{n}</Text>
        ) : (
          <Ionicons name="images-outline" size={14} color={colors.green} />
        )}
      </View>
      <Text style={typography.subtitle}>{title}</Text>
    </View>
  );
}

/** Yan yana duran küçük fotoğraf kartı (profil / kapak). */
function PhotoTile({ done, title, text, onPress, thumb }: { done: boolean; title: string; text: string; onPress: () => void; thumb: React.ReactNode }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.card, s.tileCard, done && { borderColor: colors.green }]}>
      <View style={s.thumbRow}>
        {thumb}
        {done ? (
          <View style={[s.num, s.numDone, s.check]}>
            <Ionicons name="checkmark" size={14} color={colors.onBrand} />
          </View>
        ) : null}
      </View>
      <Text style={[typography.subtitle, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[typography.caption, { textAlign: 'center', flex: 1 }]}>{text}</Text>
      <Button label={done ? 'Değiştir' : 'Seç'} icon={done ? 'refresh' : 'image-outline'} variant={done ? 'ghost' : 'secondary'} small onPress={onPress} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  pair: { flexDirection: 'row', gap: spacing.sm },
  tileCard: { flex: 1, alignItems: 'stretch', padding: spacing.md },
  thumbRow: { height: 64, alignItems: 'center', justifyContent: 'center' },
  miniAvatar: { width: 60, height: 60, borderRadius: 30 },
  miniCover: { width: '100%', height: 60, borderRadius: radius.md },
  check: { position: 'absolute', top: -4, right: -4 },
  preview: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1.5, borderColor: colors.border, overflow: 'hidden' },
  cover: { height: 130, alignItems: 'center', justifyContent: 'center' },
  coverEmpty: { alignItems: 'center', gap: 4 },
  avatarRing: { alignSelf: 'center', marginTop: -40, padding: 4, backgroundColor: colors.surface, borderRadius: 48 },
  avatar: { width: 84, height: 84, borderRadius: 42 },
  avatarEmpty: { backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.green, borderStyle: 'dashed' },
  busy: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, justifyContent: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, padding: spacing.lg, gap: spacing.sm },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  numDone: { backgroundColor: colors.green },
  numText: { color: colors.green, fontWeight: '800', fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.xs },
  tile: { width: '31.5%', aspectRatio: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.border },
  addTile: { backgroundColor: colors.soft, borderWidth: 1.5, borderColor: colors.green, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  video: { backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  remove: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
}));
