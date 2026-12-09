import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { mediaUrl } from '../core/api/client';
import { radius, spacing } from '../core/theme';
import { tagLabel, tagOf } from '../core/mediaTag';
import { MediaTagSheet, TagStrip } from './MediaTagSheet';
import { makeStyles, useTheme } from '../context/ThemeContext';
import type { usePhotoSetup } from '../viewmodels/usePhotoSetup';
import { FadeIn } from './FadeIn';
import { useGridTile } from '../viewmodels/useGridTile';
import { Button } from './ui';

/**
 * İşletme fotoğrafları: profil fotoğrafı satırı + gönderiler. Hem kurulumda hem İşletme profili düzenlemede kullanılır.
 */
export function PhotoEditor({ vm }: { vm: ReturnType<typeof usePhotoSetup> }) {
  return (
    <>
      <CoverAvatarEditor vm={vm} />
      <WorksEditor vm={vm} />
    </>
  );
}

/**
 * Profil fotoğrafı: tek satır (logo + yazı + Değiştir). Ayrı kapak yok: müşteri sayfasında kapak
 * ilk gönderi fotoğrafıdır.
 */
export function CoverAvatarEditor({ vm }: { vm: ReturnType<typeof usePhotoSetup> }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const b = vm.business;
  if (!b) return null;
  const avatar = mediaUrl(b.avatarUrl);
  return (
    <View style={s.avatarRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={avatar ? 'Profil fotoğrafını değiştir' : 'Profil fotoğrafı seç'}
        onPress={vm.pickProfile}
        disabled={vm.busy}
        style={({ pressed }) => [pressed && { opacity: 0.8 }]}
      >
        {avatar ? <Image source={{ uri: avatar }} style={s.avatar} /> : (
          <View style={[s.avatar, s.avatarEmpty]}>
            <Ionicons name="person-outline" size={26} color={colors.brand2} />
          </View>
        )}
        <View style={[s.camBadge, { backgroundColor: colors.brand2, borderColor: colors.cream }]}>
          {vm.busy ? <ActivityIndicator size="small" color={colors.onBrand} /> : <Ionicons name="camera" size={13} color={colors.onBrand} />}
        </View>
      </Pressable>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={typography.subtitle}>Profil fotoğrafı</Text>
        <Text style={typography.caption}>{vm.busy ? 'Yükleniyor…' : 'Logon ya da senin fotoğrafın.'}</Text>
      </View>
      <Button label={avatar ? 'Değiştir' : 'Seç'} variant="ghost" small onPress={vm.pickProfile} disabled={vm.busy} />
    </View>
  );
}

/** Gönderiler: işletme sayfasında görünecek fotoğraf ve videolar. */
export function WorksEditor({ vm, numbered = true }: { vm: ReturnType<typeof usePhotoSetup>; numbered?: boolean }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const grid = useGridTile(3, 8);
  if (!vm.business) return null;
  return (
    <>
      <FadeIn delay={200}>
        <View style={s.card}>
          <StepHead n={numbered ? 3 : 0} done={vm.works.length + vm.videos.length > 0} title="Gönderiler" />
          <Text style={typography.caption}>
            Yaptığın işlerden ve işletmenden paylaşmak istediğin fotoğraf ve kısa videolar (en az 3 öneririz). Müşteri işini görerek gelir. Bir seferde 10 dosyaya kadar seçebilirsin.
          </Text>
          {vm.works.length + vm.videos.length > 0 ? (
            <Text style={typography.caption}>Bir gönderiye dokun, hangi hizmet olduğunu seç: müşterin işlerine hizmete göre bakar.</Text>
          ) : null}
          <View style={s.grid} onLayout={grid.onLayout}>
            <Pressable accessibilityRole="button" accessibilityLabel="Gönderi ekle" onPress={vm.addWorks} style={[s.tile, grid.tile, s.addTile]}>
              <Ionicons name="add" size={28} color={colors.brand2} />
              <Text style={{ color: colors.brand2, fontWeight: '600', fontSize: 12 }}>Ekle</Text>
            </Pressable>
            {[...vm.works.map((u) => ({ u, video: false })), ...vm.videos.map((u) => ({ u, video: true }))].map(({ u, video }) => (
              <Pressable
                key={u}
                accessibilityRole="button"
                accessibilityLabel={tagLabel(tagOf(vm.tags, u), vm.services) ? `Etiket: ${tagLabel(tagOf(vm.tags, u), vm.services)}. Değiştir` : 'Hizmet etiketi ekle'}
                onPress={() => vm.openTag(u, video)}
                style={({ pressed }) => [s.tile, grid.tile, pressed && { opacity: 0.85 }]}
              >
                {video ? (
                  <View style={[StyleSheet.absoluteFill, s.video]}>
                    <Ionicons name="videocam" size={26} color={colors.accent} />
                  </View>
                ) : (
                  <Image source={{ uri: mediaUrl(u) }} style={StyleSheet.absoluteFill} />
                )}
                <Pressable accessibilityRole="button" onPress={() => vm.removeWork(u)} style={s.remove} hitSlop={6} accessibilityLabel="Gönderiyi sil">
                  <Ionicons name="close" size={14} color={colors.white} />
                </Pressable>
                <TagStrip label={tagLabel(tagOf(vm.tags, u), vm.services)} />
              </Pressable>
            ))}
          </View>
        </View>
      </FadeIn>
      <MediaTagSheet
        url={vm.tagging?.url ?? null}
        video={vm.tagging?.video}
        step={vm.tagging?.step}
        tag={vm.tagging ? tagOf(vm.tags, vm.tagging.url) : undefined}
        services={vm.services}
        busy={vm.busy}
        onSave={vm.saveTag}
        onClose={vm.closeTag}
      />
      {!numbered && vm.busy ? (
        <View style={s.busy}>
          <ActivityIndicator color={colors.brand2} />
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
          <Ionicons name="images-outline" size={14} color={colors.brand2} />
        )}
      </View>
      <Text style={typography.subtitle}>{title}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  busy: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, justifyContent: 'center' },
  camBadge: { position: 'absolute', right: -2, bottom: -2, width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  avatarEmpty: { backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.brand2, borderStyle: 'dashed' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, padding: spacing.lg, gap: spacing.sm },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  numDone: { backgroundColor: colors.brand2 },
  numText: { color: colors.brand2, fontWeight: '600', fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.xs },
  tile: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.border },
  addTile: { backgroundColor: colors.soft, borderWidth: 1.5, borderColor: colors.brand2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  video: { backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  remove: { position: 'absolute', top: 4, right: 4, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
}));
