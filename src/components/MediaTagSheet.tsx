import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { mediaUrl } from '../core/api/client';
import { money } from '../core/format';
import { radius, spacing } from '../core/theme';
import { makeStyles, useTheme } from '../context/ThemeContext';
import type { MediaTag, Service } from '../models/types';
import { Button, Chip, Field, Sheet } from './ui';

const CAPTION_MAX = 80;

/** Gönderi kutusunun altındaki ince etiket şeridi; etiket yoksa hiçbir şey çizmez. */
export function TagStrip({ label }: { label: string | null }) {
  const s = useStyles();
  if (!label) return null;
  // Sitedeki kartla aynı: alttan yukarı yumuşak karartma
  return (
    <LinearGradient colors={['rgba(20, 12, 9, 0)', 'rgba(20, 12, 9, 0.72)']} style={s.strip} pointerEvents="none">
      <Text style={s.stripText} numberOfLines={1}>
        {label}
      </Text>
    </LinearGradient>
  );
}

/**
 * Gönderiye "hangi hizmet" ve kısa başlık bağlama penceresi. Müşteri sayfasında Çalışmalar'da
 * hizmete göre süzme ve "Bu hizmete randevu al" düğmesi bu etiketten gelir.
 */
export function MediaTagSheet(props: TagSheetProps) {
  // Her gönderi için form baştan kurulur: mevcut etiketle açılır
  return <TagSheetInner key={props.url ?? ''} {...props} />;
}

interface TagSheetProps {
  url: string | null;
  video?: boolean;
  /** Yeni eklenenler sırayla etiketlenirken "2/3". */
  step?: string;
  tag: MediaTag | undefined;
  services: Service[];
  busy: boolean;
  onSave: (serviceId: number | null, caption: string | null) => void;
  onClose: () => void;
}

function TagSheetInner({
  url,
  video,
  step,
  tag,
  services,
  busy,
  onSave,
  onClose,
}: TagSheetProps) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const [serviceId, setServiceId] = useState<number | null>(tag?.serviceId ?? null);
  const [caption, setCaption] = useState(tag?.caption ?? '');

  const selected = services.find((x) => x.id === serviceId);
  return (
    <Sheet
      visible={!!url}
      title={step ? `Bu iş hangi hizmet? · ${step}` : 'Bu iş hangi hizmet?'}
      onClose={onClose}
      footer={
        <>
          <Button label="Kaydet" icon="checkmark" loading={busy} onPress={() => onSave(serviceId, caption.trim() || null)} />
          {step ? <Button label="Bunu atla" variant="ghost" onPress={onClose} disabled={busy} /> : null}
        </>
      }
    >
      <View style={s.head}>
        <View style={s.thumb}>
          {video ? (
            <View style={[StyleSheet.absoluteFill, s.video]}>
              <Ionicons name="videocam" size={22} color={colors.accent} />
            </View>
          ) : url ? (
            <Image source={{ uri: mediaUrl(url) }} style={StyleSheet.absoluteFill} />
          ) : null}
        </View>
        <Text style={[typography.caption, { flex: 1 }]}>
          Müşterin işlerine hizmete göre bakar; beğendiği işten doğrudan o hizmete randevu alır.
        </Text>
      </View>

      <Text style={typography.label}>Hizmet</Text>
      {services.length === 0 ? (
        <Text style={typography.caption}>Önce hizmet eklemelisin.</Text>
      ) : (
        <View style={s.wrap}>
          <Chip label="Belirtme" selected={serviceId === null} onPress={() => setServiceId(null)} />
          {services.map((sv) => (
            <Chip key={sv.id} label={sv.name} selected={serviceId === sv.id} onPress={() => setServiceId(sv.id)} />
          ))}
        </View>
      )}
      {selected ? (
        <Text style={typography.caption}>
          Müşteri bu işin altında “{selected.name} · {money(selected.price)}” görür.
        </Text>
      ) : null}

      <Field
        label="Kısa başlık (isteğe bağlı)"
        value={caption}
        onChangeText={(v) => setCaption(v.slice(0, CAPTION_MAX))}
        placeholder="Örn. Skin fade, gelin başı"
        hint={`${caption.length}/${CAPTION_MAX}`}
        maxLength={CAPTION_MAX}
      />
    </Sheet>
  );
}

const useStyles = makeStyles((colors) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: { width: 64, height: 64, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.border },
  video: { backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  strip: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 8, paddingTop: 22, paddingBottom: 7 },
  stripText: { color: colors.white, fontSize: 12, fontWeight: '600', letterSpacing: 0.1 },
}));
