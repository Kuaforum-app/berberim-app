import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { useTheme } from '../context/ThemeContext';
import { isPackage, packageSuggestions, partsTotal } from '../core/combo';
import { minutesText, money } from '../core/format';
import { radius, spacing } from '../core/theme';
import { mediaUrl } from '../core/api/client';
import type { Service } from '../models/types';
import type { useServices } from '../viewmodels/useServices';
import { Button, Chip, Empty, Field, SectionTitle, Sheet, Switcher } from './ui';

/** Hızlı başlangıç için önerilen tek işlemler (dokununca adı dolu "Yeni hizmet" açılır). Paketler ayrı bölümde önerilir. */
const SUGGESTIONS = ['Saç kesimi', 'Sakal tıraşı', 'Çocuk tıraşı', 'Yıkama + fön', 'Cilt bakımı', 'Kaş alma'];

/**
 * Hizmetler iki bölüm: Tek işlemler ve Paket işlemler. Paket bölümünde işletmenin tek işlemlerinden
 * kurulabilen hazır paketler otomatik önerilir; istenirse özel paket de oluşturulur.
 * Menü → Hizmetler ve kurulum sihirbazı kullanır.
 */
export function ServicesEditor({
  vm,
  suggestions = false,
  section = 'all',
  addLink = true,
}: {
  vm: ReturnType<typeof useServices>;
  suggestions?: boolean;
  /** Kurulumda iki ayrı adım: önce 'singles', sonra 'packages'. Menüde ikisi birden. */
  section?: 'all' | 'singles' | 'packages';
  /** Başlıktaki "+ Ekle" bağlantısı. Hizmetler ekranında altta büyük "Tek işlem ekle" düğmesi var, orada kapalı. */
  addLink?: boolean;
}) {
  const { colors, typography } = useTheme();
  const d = vm.draft;
  const singles = vm.services.filter((s) => !isPackage(s));
  const packages = vm.services.filter(isPackage);
  const activeSingles = singles.filter((s) => s.active);
  const existing = new Set(vm.services.map((s) => s.name.toLocaleLowerCase('tr')));
  const ideas = suggestions ? SUGGESTIONS.filter((n) => !existing.has(n.toLocaleLowerCase('tr'))) : [];
  const packageIdeas = packageSuggestions(vm.services);
  const nameOf = (id: number) => vm.services.find((x) => x.id === id)?.name;

  return (
    <>
      {/* ---------- Tek işlemler ---------- */}
      {section !== 'packages' ? (
        <>
      <SectionTitle title="Tek işlemler" action={addLink ? { label: '+ Ekle', onPress: vm.openNew } : undefined} />
      {ideas.length > 0 ? (
        <View style={{ gap: 6 }}>
          <Text style={typography.caption}>Hızlı ekle:</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ideas.map((n) => (
              <Chip
                key={n}
                label={`+ ${n}`}
                onPress={() => {
                  vm.openNew();
                  vm.patch({ name: n });
                }}
              />
            ))}
          </View>
        </View>
      ) : null}
      {singles.length === 0 ? (
        <Empty icon="cut-outline" title="Henüz hizmet yok" text="Saç kesimi, sakal gibi tek işlemlerini ekle. Hizmet olmadan müşteri randevu isteyemez." />
      ) : (
        singles.map((s) => <ServiceRow key={s.id} s={s} onPress={() => vm.openEdit(s)} />)
      )}
        </>
      ) : null}

      {/* ---------- Paket işlemler ---------- */}
      {section !== 'singles' ? (
        <>
      <SectionTitle title="Paket işlemler" action={activeSingles.length >= 2 ? { label: '+ Paket oluştur', onPress: () => vm.openPackage() } : undefined} />
      <Text style={typography.caption}>Birkaç işlemi tek fiyata sun. Müşteri paketi seçince içindekileri ayrıca seçemez.</Text>
      {packages.map((s) => (
        <ServiceRow
          key={s.id}
          s={s}
          onPress={() => vm.openEdit(s)}
          sub={(s.includesServiceIds ?? []).map(nameOf).filter(Boolean).join(' + ')}
          saving={partsTotal(vm.services, s.includesServiceIds ?? []).price - s.price}
        />
      ))}
      {packageIdeas.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.caption, { fontWeight: '600' }]}>Önerilen paketler</Text>
          {packageIdeas.map((p) => (
            <Pressable
              key={p.name}
              accessibilityRole="button"
              accessibilityLabel={p.convertId != null ? `${p.name} hizmetini pakete çevir` : `${p.name} paketini oluştur`}
              onPress={() => vm.openPackage(p)}
              style={({ pressed }) => [
                { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, minHeight: 56, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.brand2, backgroundColor: colors.soft },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Ionicons name="sparkles-outline" size={20} color={colors.brand2} />
              <View style={{ flex: 1 }}>
                <Text style={typography.subtitle}>{p.name}</Text>
                <Text style={typography.caption}>
                  {p.convertId != null ? 'Tek işlem olarak girilmiş; pakete çevir: ' : ''}
                  {p.includes.map(nameOf).filter(Boolean).join(' + ')} · ayrı ayrı {money(p.sum)}
                </Text>
              </View>
              <Text style={{ color: colors.brand2, fontWeight: '600' }}>{p.convertId != null ? 'Çevir' : 'Ekle'}</Text>
            </Pressable>
          ))}
        </View>
      ) : packages.length === 0 ? (
        <Text style={typography.caption}>
          {activeSingles.length < 2 ? 'Paket için önce en az iki tek işlem ekle.' : 'Henüz paket yok. “+ Paket oluştur” ile kendi paketini kur.'}
        </Text>
      ) : null}
        </>
      ) : null}

      <Sheet
        visible={!!d}
        title={d?.isPackage ? (d.id == null ? 'Yeni paket' : 'Paketi düzenle') : d?.id == null ? 'Yeni hizmet' : 'Hizmeti düzenle'}
        onClose={vm.close}
        footer={
          <>
            <Button label="Kaydet" onPress={vm.save} loading={vm.busy} />
            {d?.id != null ? <Button label="Sil" variant="danger" onPress={vm.remove} disabled={vm.busy} /> : null}
          </>
        }
      >
        {d ? (
          d.isPackage ? (
            <>
              <Field label="Paket adı" value={d.name} onChangeText={(v) => vm.patch({ name: v })} placeholder="Örn. Saç + sakal" autoCapitalize="sentences" />
              <View style={{ gap: 6 }}>
                <Text style={typography.caption}>İçindeki işlemler (en az iki)</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {activeSingles.filter((x) => x.id !== d.id).map((x) => (
                    <Chip key={x.id} label={`${x.name} · ${money(x.price)}`} selected={d.includes.includes(x.id)} onPress={() => vm.toggleInclude(x.id)} />
                  ))}
                </View>
              </View>
              <PackagePrice vm={vm} />
              <Field label="Tahmini süre (dk)" value={d.duration} onChangeText={(v) => vm.patch({ duration: v.replace(/\D/g, '') })} keyboardType="number-pad" placeholder="45" hint="İçindeki işlemlerin süreleri toplanarak önerilir." />
              <Field label="Açıklama (isteğe bağlı)" value={d.description} onChangeText={(v) => vm.patch({ description: v })} multiline />
              <ServicePhoto vm={vm} />
              {d.id != null ? <Switcher label="Aktif" value={d.active} onChange={(v) => vm.patch({ active: v })} hint="Kapalıysa müşteriler görmez." /> : null}
            </>
          ) : (
            <>
              <Field label="Hizmet adı" value={d.name} onChangeText={(v) => vm.patch({ name: v })} placeholder="Örn. Saç kesimi" autoCapitalize="sentences" />
              <Field label="Fiyat (₺)" value={d.price} onChangeText={(v) => vm.patch({ price: v })} keyboardType="decimal-pad" placeholder="300" />
              <Field label="Tahmini süre (dk)" value={d.duration} onChangeText={(v) => vm.patch({ duration: v.replace(/\D/g, '') })} keyboardType="number-pad" placeholder="30" hint="İsteğe bağlı. Onay ekranında öneri olarak çıkar." />
              <Field label="Açıklama (isteğe bağlı)" value={d.description} onChangeText={(v) => vm.patch({ description: v })} multiline />
              <ServicePhoto vm={vm} />
              {d.id != null ? <Switcher label="Aktif" value={d.active} onChange={(v) => vm.patch({ active: v })} hint="Kapalıysa müşteriler görmez." /> : null}
            </>
          )
        ) : null}
      </Sheet>
    </>
  );
}

/** Liste satırı: ad, süre/içerik, fiyat; pakette kazanç rozeti. */
function ServiceRow({ s, onPress, sub, saving }: { s: Service; onPress: () => void; sub?: string; saving?: number }) {
  const { colors, typography } = useTheme();
  const meta = [sub || null, s.durationMinutes ? `~${minutesText(s.durationMinutes)}` : null, !s.active ? 'Pasif' : null].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${s.name}, ${money(s.price)}${sub ? `, içinde ${sub}` : ''}`}
      onPress={onPress}
      style={({ pressed }) => [
        { paddingVertical: spacing.sm + 2, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.border },
        !s.active && { opacity: 0.55 },
        pressed && { backgroundColor: colors.neutralSoft },
      ]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={typography.subtitle}>{s.name}</Text>
          <Text style={typography.caption}>{meta || 'Süre belirtilmedi'}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          {s.price > 0 ? (
            <Text style={typography.subtitle}>{money(s.price)}</Text>
          ) : (
            // Müşteri sitesinde "Fiyat sorunuz" görünür; sahibe girmesi hatırlatılır.
            <Text style={[typography.caption, { color: colors.warning, fontWeight: '600' }]}>Fiyat girilmemiş</Text>
          )}
          {saving && saving > 0 ? <Text style={[typography.caption, { color: colors.brand2, fontWeight: '600' }]}>{money(saving)} avantajlı</Text> : null}
        </View>
      </View>
    </Pressable>
  );
}

/** Paket fiyatı: ayrı ayrı toplamı ve müşterinin kazancını gösterir. */
function PackagePrice({ vm }: { vm: ReturnType<typeof useServices> }) {
  const { colors } = useTheme();
  const d = vm.draft!;
  const sum = partsTotal(vm.services, d.includes).price;
  const price = Number(d.price.replace(',', '.'));
  const save = Number.isFinite(price) ? sum - price : 0;
  return (
    <Field
      label="Paket fiyatı (₺)"
      value={d.price}
      onChangeText={(v) => vm.patch({ price: v })}
      keyboardType="decimal-pad"
      placeholder={sum > 0 ? String(sum) : '400'}
      hint={
        d.includes.length === 0
          ? 'İşlemleri seçince fiyat önerilir.'
          : `Ayrı ayrı ${money(sum)}${save > 0 ? ` · müşteri ${money(save)} kazanır` : save < 0 ? ' · paket ayrı ayrıdan pahalı' : ''}`
      }
      style={save < 0 ? { borderColor: colors.warning } : undefined}
    />
  );
}

/** Uzmanlık fotoğrafı: müşteri sitesinde "Uzmanlık alanlarımız" kartında ve hizmet seçiminde görünür. */
function ServicePhoto({ vm }: { vm: ReturnType<typeof useServices> }) {
  const { colors, typography } = useTheme();
  const url = vm.draft?.imageUrl;
  return (
    <View style={{ gap: 6 }}>
      <Text style={typography.caption}>Fotoğraf (isteğe bağlı) · müşteri sayfasında "Uzmanlık alanlarımız" bölümünde görünür</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        {url ? (
          <Image source={{ uri: mediaUrl(url) }} style={{ width: 64, height: 80, borderRadius: radius.md, backgroundColor: colors.soft }} accessibilityLabel="Hizmet fotoğrafı" />
        ) : (
          <View style={{ width: 64, height: 80, borderRadius: radius.md, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="image-outline" size={24} color={colors.muted} />
          </View>
        )}
        <View style={{ flex: 1, gap: 6 }}>
          <Button label={url ? 'Değiştir' : 'Fotoğraf ekle'} icon="camera-outline" variant="secondary" small onPress={vm.pickPhoto} loading={vm.photoBusy} />
          {url ? <Button label="Kaldır" variant="ghost" small onPress={vm.removePhoto} disabled={vm.photoBusy} /> : null}
        </View>
      </View>
    </View>
  );
}
