import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { mediaUrl } from '../core/api/client';
import { hm, money, WEEKDAYS } from '../core/format';
import { displayPhone } from '../core/phone';
import { radius, spacing } from '../core/theme';
import * as owner from '../services/ownerService';
import { useResource } from '../viewmodels/useResource';
import { makeStyles, useTheme } from '../context/ThemeContext';
import { FadeIn } from './FadeIn';
import { Avatar, ErrorView, Loading } from './ui';

/**
 * İşletmenin kendi profili: kapak, profil fotoğrafı, iletişim, çalışma saatleri, hizmetler, ekip ve galeri.
 * Profil sekmesi ve kurulum sihirbazının son adımı kullanır (veriyi kendisi yükler).
 */
/** onEdit verilirse ilgili bölüm başlığında "Düzenle" çıkar (kurulum sihirbazı vermez). */
export function ProfilePreview({ onEdit }: { onEdit?: { services?: () => void; staff?: () => void } } = {}) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const res = useResource(async () => {
    const [b, services, staff] = await Promise.all([owner.getBusiness(), owner.getAllServices(), owner.getAllStaff()]);
    return { b, services: services.filter((s) => s.active), staff: staff.filter((s) => s.active) };
  });
  // Kapak/logo yüklenemezse (internet yok, dosya silinmiş) boş kutu yerine "yok" görünümüne düş
  const [coverFailed, setCoverFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  if (res.loading && !res.data) return <Loading label="Profil yükleniyor…" />;
  if (res.error && !res.data) return <ErrorView message={res.error} onRetry={res.reload} />;
  if (!res.data) return null;
  const { b, services, staff } = res.data;
  const cover = mediaUrl(b.coverImageUrl);
  const logo = mediaUrl(b.avatarUrl);
  const closed = WEEKDAYS.filter((d) => b.closedDays.includes(d.value)).map((d) => d.short);
  const mediaCount = b.galleryImages.length + b.videos.length;
  const instagram = b.instagramUrl?.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '');

  return (
    <>
      {/* Kapak + profil fotoğrafı + ad */}
      <FadeIn>
        <View style={s.card}>
          <View style={[s.cover, { backgroundColor: b.coverColor ?? colors.ink }]}>
            {cover && !coverFailed ? (
              <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setCoverFailed(true)} accessibilityLabel="Kapak fotoğrafı" />
            ) : (
              <Missing icon="image-outline" text={coverFailed ? 'Kapak fotoğrafı yüklenemedi' : 'Kapak fotoğrafı yok'} light />
            )}
          </View>
          <View style={s.head}>
            <View style={s.logoWrap}>
              {logo && !logoFailed ? (
                <Image source={{ uri: logo }} style={s.logo} onError={() => setLogoFailed(true)} accessibilityLabel="Profil fotoğrafı" />
              ) : (
                <View style={[s.logo, s.logoEmpty]}>
                  <Ionicons name="storefront" size={28} color={colors.green} />
                </View>
              )}
            </View>
            <Text style={[typography.title, { textAlign: 'center' }]}>{b.name}</Text>
            {b.bio ? <Text style={[typography.body, s.center, { lineHeight: 21 }]}>{b.bio}</Text> : <Text style={[typography.caption, s.center]}>Hakkında yazısı yok</Text>}
          </View>

          {/* Kısa sayılar */}
          <View style={s.stats}>
            <Stat value={services.length} label="Hizmet" />
            <View style={s.statLine} />
            <Stat value={staff.length} label="Personel" />
            <View style={s.statLine} />
            <Stat value={mediaCount} label="Gönderi" />
          </View>
        </View>
      </FadeIn>

      {/* İletişim ve saatler */}
      <FadeIn delay={60}>
        <Section title="İletişim ve çalışma saatleri">
          <Row icon="call-outline" text={b.phoneNumber ? displayPhone(b.phoneNumber) : null} empty="Telefon yok" />
          <Row icon="location-outline" text={b.address} empty="Adres yok" />
          {instagram ? <Row icon="logo-instagram" text={instagram} /> : null}
          <Row icon="time-outline" text={`${hm(b.workStartTime)} – ${hm(b.workEndTime)}`} />
          <Row icon="moon-outline" text={closed.length ? `Kapalı: ${closed.join(', ')}` : 'Her gün açık'} />
        </Section>
      </FadeIn>

      {/* Hizmetler */}
      <FadeIn delay={120}>
        <Section title={`Hizmetler (${services.length})`} onEdit={onEdit?.services}>
          {services.length === 0 ? (
            <Text style={[typography.caption, { color: colors.danger }]}>Henüz hizmet yok.</Text>
          ) : (
            services.map((sv, i) => (
              <View key={sv.id} style={[s.service, i > 0 && s.divider]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={typography.body}>{sv.name}</Text>
                  {sv.durationMinutes ? <Text style={typography.caption}>~{sv.durationMinutes} dk</Text> : null}
                </View>
                <Text style={{ color: colors.green, fontWeight: '800' }}>{money(sv.price)}</Text>
              </View>
            ))
          )}
        </Section>
      </FadeIn>

      {/* Ekip */}
      {staff.length > 0 ? (
        <FadeIn delay={180}>
          <Section title={`Ekip (${staff.length})`} onEdit={onEdit?.staff}>
            <View style={s.team}>
              {staff.map((st) => (
                <View key={st.id} style={s.member}>
                  <Avatar name={st.fullName} url={st.avatarUrl} size={52} />
                  <Text style={[typography.caption, { color: colors.ink, fontWeight: '700' }]} numberOfLines={1}>
                    {st.fullName.split(' ')[0]}
                  </Text>
                  {st.title ? (
                    <Text style={[typography.caption, { fontSize: 12 }]} numberOfLines={1}>
                      {st.title}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          </Section>
        </FadeIn>
      ) : null}

      {/* Gönderiler */}
      <FadeIn delay={240}>
        <Section title={`Gönderiler (${mediaCount})`}>
          {mediaCount === 0 ? (
            <Text style={typography.caption}>Henüz gönderi yok.</Text>
          ) : (
            <View style={s.grid}>
              {b.galleryImages.map((u) => (
                <GalleryTile key={u} uri={mediaUrl(u)} />
              ))}
              {b.videos.map((u) => (
                <View key={u} style={[s.tile, s.video]}>
                  <Ionicons name="videocam" size={24} color={colors.accent} />
                </View>
              ))}
            </View>
          )}
        </Section>
      </FadeIn>
    </>
  );
}

/**
 * Galeri karesi. Fotograf yuklenemezse (telefon internete cikamiyor, adres olu, dosya silinmis)
 * bos bir kutu birakmak yerine kirik gorsel simgesi gosterir: kullanici "uygulama bozuk" sanmasin.
 */
function GalleryTile({ uri }: { uri?: string }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const [failed, setFailed] = useState(!uri);
  if (failed) {
    return (
      <View style={[s.tile, s.tileBroken]} accessibilityRole="image" accessibilityLabel="Fotoğraf yüklenemedi">
        <Ionicons name="image-outline" size={20} color={colors.muted} />
        <Text style={[typography.caption, { fontSize: 10, textAlign: 'center', marginTop: 2 }]}>Yüklenemedi</Text>
      </View>
    );
  }
  return <Image source={{ uri }} style={s.tile} onError={() => setFailed(true)} accessibilityIgnoresInvertColors />;
}

function Section({ title, children, onEdit }: { title: string; children: React.ReactNode; onEdit?: () => void }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <View style={[s.card, s.section]}>
      <View style={s.sectionHead}>
        <Text style={[typography.subtitle, { flex: 1 }]}>{title}</Text>
        {onEdit ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`${title} düzenle`} onPress={onEdit} hitSlop={12} style={({ pressed }) => [s.editLink, pressed && { opacity: 0.6 }]}>
            <Ionicons name="create-outline" size={16} color={colors.green} />
            <Text style={{ color: colors.green, fontWeight: '700' }}>Düzenle</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function Row({ icon, text, empty }: { icon: keyof typeof Ionicons.glyphMap; text: string | null | undefined; empty?: string }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const has = !!text?.trim();
  return (
    <View style={s.row}>
      <Ionicons name={icon} size={18} color={has ? colors.green : colors.muted} />
      <Text style={[typography.body, { flex: 1 }, !has && { color: colors.muted }]}>{has ? text : empty}</Text>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <View style={s.stat}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink }}>{value}</Text>
      <Text style={[typography.caption, { fontSize: 12 }]}>{label}</Text>
    </View>
  );
}

function Missing({ icon, text, light }: { icon: keyof typeof Ionicons.glyphMap; text: string; light?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <Ionicons name={icon} size={22} color={light ? colors.accent : colors.muted} />
      <Text style={{ color: light ? colors.accent : colors.muted, fontWeight: '600', fontSize: 12 }}>{text}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1.5, borderColor: colors.border, overflow: 'hidden' },
  cover: { height: 140 },
  head: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, marginTop: -44 },
  logoWrap: { padding: 4, backgroundColor: colors.surface, borderRadius: 48 },
  logo: { width: 84, height: 84, borderRadius: 42 },
  logoEmpty: { backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  stats: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: spacing.md },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statLine: { width: 1, height: 28, backgroundColor: colors.border },
  section: { padding: spacing.lg, gap: spacing.md },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  editLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  service: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  divider: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  team: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  member: { alignItems: 'center', gap: 2, width: 68 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tile: { width: '32%', aspectRatio: 1, borderRadius: 10, backgroundColor: colors.border },
  video: { backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  tileBroken: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft },
}));
