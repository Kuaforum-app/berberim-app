import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { mediaUrl } from '../core/api/client';
import { WEB_BASE_URL } from '../core/config';
import { toast } from '../core/toast';
import { pickMedia } from '../services/mediaPicker';
import * as panel from '../services/panelService';
import { useAction } from '../viewmodels/useAction';
import { isPackage, partsTotal } from '../core/combo';
import { hm, money, WEEKDAYS } from '../core/format';
import { displayPhone } from '../core/phone';
import { radius, spacing } from '../core/theme';
import * as owner from '../services/ownerService';
import { useResource } from '../viewmodels/useResource';
import { makeStyles, useTheme } from '../context/ThemeContext';
import { FadeIn } from './FadeIn';
import { TagStrip } from './MediaTagSheet';
import { tagLabel, tagOf } from '../core/mediaTag';
import { useGridTile } from '../viewmodels/useGridTile';
import { Avatar, ErrorView, Loading } from './ui';

/**
 * İşletmenin kendi profili: kapak, profil fotoğrafı, iletişim, çalışma saatleri, hizmetler, ekip ve galeri.
 * Profil sekmesi ve kurulum sihirbazının son adımı kullanır (veriyi kendisi yükler).
 */
/** onEdit verilirse ilgili bölüm başlığında "Düzenle" çıkar (kurulum sihirbazı vermez). */
export function ProfilePreview({ onEdit }: { onEdit?: { info?: () => void; hours?: () => void; services?: () => void; staff?: () => void; media?: () => void } } = {}) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const res = useResource(async () => {
    const [b, services, staff] = await Promise.all([owner.getBusiness(), owner.getAllServices(), owner.getAllStaff()]);
    return { b, services: services.filter((s) => s.active), staff: staff.filter((s) => s.active) };
  });
  // Kapak/logo yüklenemezse (internet yok, dosya silinmiş) boş kutu yerine "yok" görünümüne düş
  const [coverFailed, setCoverFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const grid = useGridTile(3, GRID_GAP);
  const { busy, run } = useAction();

  /** Kapak ya da logo: fotoğraf seçilir, yüklenir, işletmeye yazılır (yalnız düzenlenebilir profilde). */
  async function changeImage(kind: 'avatarUrl' | 'coverImageUrl') {
    const [file] = await pickMedia(kind === 'avatarUrl' ? { aspect: [1, 1] } : { aspect: [16, 9] });
    if (!file) return;
    const b = await run(async () => {
      const up = await panel.uploadFile(file);
      return owner.updateBusiness({ [kind]: up.url });
    }, 'Fotoğraf yüklenemedi');
    if (b && res.data) {
      res.setData({ ...res.data, b });
      if (kind === 'coverImageUrl') setCoverFailed(false);
      else setLogoFailed(false);
      toast(kind === 'coverImageUrl' ? 'Kapak fotoğrafı güncellendi' : 'Logo güncellendi');
    }
  }

  if (res.loading && !res.data) return <Loading label="Profil yükleniyor…" />;
  if (res.error && !res.data) return <ErrorView message={res.error} onRetry={res.reload} />;
  if (!res.data) return null;
  const { b, services, staff } = res.data;
  const singles = services.filter((x) => !isPackage(x));
  const packages = services.filter(isPackage);
  // Kapak yalnız işletme seçtiyse (galeriden otomatik alınmaz; yakın çekim fotoğraf kapağı bozuyordu)
  const cover = mediaUrl(b.coverImageUrl);
  const editable = !!onEdit;
  const logo = mediaUrl(b.avatarUrl);
  const closed = WEEKDAYS.filter((d) => b.closedDays.includes(d.value)).map((d) => d.short);
  const mediaCount = b.galleryImages.length + b.videos.length;
  const instagram = b.instagramUrl?.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '');

  return (
    <>
      {/* Kapak + profil fotoğrafı + ad */}
      <FadeIn>
        <View style={s.card}>
          <View style={[s.cover, { backgroundColor: b.coverColor ?? colors.soft }]}>
            {cover && !coverFailed ? (
              <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setCoverFailed(true)} accessibilityLabel="Kapak fotoğrafı" />
            ) : !b.coverColor ? (
              <Image source={{ uri: `${WEB_BASE_URL}/media/kapak-varsayilan.jpg` }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel="Varsayılan kapak" />
            ) : null}
            {editable ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Kapak fotoğrafını değiştir"
                onPress={() => changeImage('coverImageUrl')}
                disabled={busy}
                hitSlop={8}
                style={({ pressed }) => [s.coverBtn, pressed && { opacity: 0.8 }]}
              >
                <Ionicons name="camera-outline" size={15} color={colors.white} />
                <Text style={s.coverBtnText}>{b.coverImageUrl ? 'Kapağı değiştir' : 'Kapak ekle'}</Text>
              </Pressable>
            ) : null}
          </View>
          <View style={s.head}>
            <Pressable
              style={s.logoWrap}
              disabled={!editable || busy}
              onPress={() => changeImage('avatarUrl')}
              accessibilityRole={editable ? 'button' : undefined}
              accessibilityLabel={editable ? 'Logoyu değiştir' : undefined}
            >
              {logo && !logoFailed ? (
                <Image source={{ uri: logo }} style={s.logo} onError={() => setLogoFailed(true)} accessibilityLabel="Profil fotoğrafı" />
              ) : (
                <View style={[s.logo, s.logoEmpty]}>
                  <Ionicons name="storefront" size={28} color={colors.brand2} />
                </View>
              )}
              {editable ? (
                <View style={s.logoEdit}>
                  <Ionicons name="camera" size={13} color={colors.onBrand} />
                </View>
              ) : null}
            </Pressable>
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
        <Section title="Çalışma saatleri" onEdit={onEdit?.hours ?? onEdit?.info}>
          <Row icon="time-outline" text={`${hm(b.workStartTime)} – ${hm(b.workEndTime)}`} />
          <Row icon="moon-outline" text={closed.length ? `Kapalı: ${closed.join(', ')}` : 'Her gün açık'} />
        </Section>
        <Section title="İletişim" onEdit={onEdit?.info}>
          <Row icon="call-outline" text={b.phoneNumber ? displayPhone(b.phoneNumber) : null} empty="Telefon yok" />
          <Row icon="location-outline" text={b.address} empty="Adres yok" />
          {instagram ? <Row icon="logo-instagram" text={instagram} /> : null}
        </Section>
      </FadeIn>

      {/* Hizmetler: tek işlemler ve paketler ayrı kartlarda */}
      <FadeIn delay={120}>
        <Section title={`Hizmetler (${singles.length})`} onEdit={onEdit?.services}>
          {singles.length === 0 ? (
            <Text style={[typography.caption, { color: colors.danger }]}>Henüz hizmet yok.</Text>
          ) : (
            singles.map((sv, i) => (
              <View key={sv.id} style={[s.service, i > 0 && s.divider]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={typography.body}>{sv.name}</Text>
                  {sv.durationMinutes ? <Text style={typography.caption}>~{sv.durationMinutes} dk</Text> : null}
                </View>
                <Text style={{ color: colors.brand2, fontWeight: '600' }}>{money(sv.price)}</Text>
              </View>
            ))
          )}
        </Section>
      </FadeIn>

      {packages.length > 0 ? (
        <FadeIn delay={150}>
          <Section title={`Paketler (${packages.length})`} onEdit={onEdit?.services}>
            {packages.map((sv, i) => {
              const parts = partsTotal(services, sv.includesServiceIds ?? []);
              const kar = parts.price - sv.price;
              const icerik = (sv.includesServiceIds ?? []).map((id) => services.find((x) => x.id === id)?.name).filter(Boolean).join(' + ');
              return (
                <View key={sv.id} style={[s.service, i > 0 && s.divider]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={typography.body}>{sv.name}</Text>
                    {icerik ? <Text style={typography.caption} numberOfLines={2}>{icerik}</Text> : null}
                    {sv.durationMinutes ? <Text style={typography.caption}>~{sv.durationMinutes} dk</Text> : null}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <Text style={{ color: colors.brand2, fontWeight: '600' }}>{money(sv.price)}</Text>
                    {kar > 0 ? <Text style={[typography.caption, { color: colors.brand2 }]}>{money(kar)} avantajlı</Text> : null}
                  </View>
                </View>
              );
            })}
          </Section>
        </FadeIn>
      ) : null}

      {/* Ekip */}
      {staff.length > 0 ? (
        <FadeIn delay={180}>
          <Section title={`Ekip (${staff.length})`} onEdit={onEdit?.staff}>
            <View style={s.team}>
              {staff.map((st) => (
                <View key={st.id} style={s.member}>
                  <Avatar name={st.fullName} url={st.avatarUrl} size={52} />
                  <Text style={[typography.caption, { color: colors.ink, fontWeight: '600' }]} numberOfLines={1}>
                    {st.fullName.split(' ')[0]}
                  </Text>
                  {st.title ? (
                    <Text style={typography.caption} numberOfLines={1}>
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
        <Section title={`Gönderiler (${mediaCount})`} onEdit={onEdit?.media}>
          {mediaCount === 0 ? (
            <Text style={typography.caption}>Henüz gönderi yok.</Text>
          ) : (
            <View style={s.grid} onLayout={grid.onLayout}>
              {b.galleryImages.map((u) => (
                <View key={u} style={[s.tile, grid.tile]}>
                  <GalleryTile uri={mediaUrl(u)} size={grid.tile} />
                  <TagStrip label={tagLabel(tagOf(b.galleryItems, u), services)} />
                </View>
              ))}
              {b.videos.map((u) => (
                <View key={u} style={[s.tile, grid.tile, s.video]}>
                  <Ionicons name="videocam" size={24} color={colors.accent} />
                  <TagStrip label={tagLabel(tagOf(b.videoItems, u), services)} />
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
function GalleryTile({ uri, size }: { uri?: string; size: { width: number; height: number } }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const [failed, setFailed] = useState(!uri);
  if (failed) {
    return (
      <View style={[s.tile, size, s.tileBroken]} accessibilityRole="image" accessibilityLabel="Fotoğraf yüklenemedi">
        <Ionicons name="image-outline" size={20} color={colors.muted} />
        <Text style={[typography.caption, { fontSize: 11, textAlign: 'center', marginTop: 2 }]}>Yüklenemedi</Text>
      </View>
    );
  }
  return (
    <View style={[s.tile, size]}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
    </View>
  );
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
            <Ionicons name="create-outline" size={16} color={colors.brand2} />
            <Text style={{ color: colors.brand2, fontWeight: '600' }}>Düzenle</Text>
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
      <Ionicons name={icon} size={18} color={has ? colors.brand2 : colors.muted} />
      <Text style={[typography.body, { flex: 1 }, !has && { color: colors.muted }]}>{has ? text : empty}</Text>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  return (
    <View style={s.stat}>
      <Text style={{ fontSize: 18, fontWeight: '600', color: colors.ink }}>{value}</Text>
      <Text style={typography.caption}>{label}</Text>
    </View>
  );
}

const GRID_GAP = 6;

const useStyles = makeStyles((colors) => ({
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1.5, borderColor: colors.border, overflow: 'hidden' },
  cover: { height: 96 },
  coverBtn: { position: 'absolute', right: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.45)' },
  coverBtnText: { color: colors.white, fontSize: 12, fontWeight: '600' },
  logoEdit: { position: 'absolute', right: 4, bottom: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.brand2, borderWidth: 2, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
  tile: { borderRadius: 10, overflow: 'hidden', backgroundColor: colors.border },
  video: { backgroundColor: '#1E1512', alignItems: 'center', justifyContent: 'center' },
  tileBroken: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft },
}));
