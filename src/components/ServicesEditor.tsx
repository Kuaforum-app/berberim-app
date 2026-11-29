import React from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '../context/ThemeContext';
import { minutesText, money } from '../core/format';
import type { useServices } from '../viewmodels/useServices';
import { Button, Card, Chip, Empty, Field, Sheet, Switcher } from './ui';

/** Hızlı başlangıç için önerilen hizmetler (dokununca adı dolu "Yeni hizmet" açılır). */
const SUGGESTIONS = ['Saç kesimi', 'Sakal tıraşı', 'Saç + sakal', 'Çocuk tıraşı', 'Yıkama + fön', 'Cilt bakımı'];

/** Hizmet listesi + ekleme/düzenleme penceresi. Menü → Hizmetler ve kurulum sihirbazı kullanır. */
export function ServicesEditor({ vm, suggestions = false }: { vm: ReturnType<typeof useServices>; suggestions?: boolean }) {
  const { colors, typography } = useTheme();
  const d = vm.draft;
  const existing = new Set(vm.services.map((s) => s.name.toLocaleLowerCase('tr')));
  const ideas = suggestions ? SUGGESTIONS.filter((n) => !existing.has(n.toLocaleLowerCase('tr'))) : [];
  return (
    <>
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
      {vm.services.length === 0 ? (
        <Empty icon="cut-outline" title="Henüz hizmet yok" text="Saç kesimi, sakal gibi hizmetlerini ekle. Hizmet olmadan müşteri randevu isteyemez." />
      ) : (
        vm.services.map((s) => (
          <Card key={s.id} onPress={() => vm.openEdit(s)} style={!s.active ? { opacity: 0.55 } : undefined}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={typography.subtitle}>{s.name}</Text>
                <Text style={typography.caption}>
                  {[
                    s.durationMinutes ? `~${minutesText(s.durationMinutes)}` : null,
                    (s.includesServiceIds ?? []).length ? `Kombo: ${(s.includesServiceIds ?? []).map((id) => vm.services.find((x) => x.id === id)?.name).filter(Boolean).join(' + ')}` : null,
                    !s.active ? 'Pasif' : null,
                  ].filter(Boolean).join(' · ') || 'Süre belirtilmedi'}
                </Text>
              </View>
              <Text style={{ fontWeight: '800', color: colors.ink }}>{money(s.price)}</Text>
            </View>
          </Card>
        ))
      )}

      <Sheet
        visible={!!d}
        title={d?.id == null ? 'Yeni hizmet' : 'Hizmeti düzenle'}
        onClose={vm.close}
        footer={
          <>
            <Button label="Kaydet" onPress={vm.save} loading={vm.busy} />
            {d?.id != null ? <Button label="Sil" variant="danger" onPress={vm.remove} disabled={vm.busy} /> : null}
          </>
        }
      >
        {d ? (
          <>
            <Field label="Hizmet adı" value={d.name} onChangeText={(v) => vm.patch({ name: v })} placeholder="Örn. Saç kesimi" autoCapitalize="sentences" />
            <Field label="Fiyat (₺)" value={d.price} onChangeText={(v) => vm.patch({ price: v })} keyboardType="decimal-pad" placeholder="300" />
            <Field label="Tahmini süre (dk)" value={d.duration} onChangeText={(v) => vm.patch({ duration: v.replace(/\D/g, '') })} keyboardType="number-pad" placeholder="30" hint="İsteğe bağlı. Onay ekranında öneri olarak çıkar." />
            <Field label="Açıklama (isteğe bağlı)" value={d.description} onChangeText={(v) => vm.patch({ description: v })} multiline />
            {vm.services.some((x) => x.active && x.id !== d.id && !(x.includesServiceIds ?? []).length) ? (
              <View style={{ gap: 6 }}>
                <Text style={typography.caption}>İçindeki hizmetler (kombo ise)</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {vm.services
                    .filter((x) => x.active && x.id !== d.id && !(x.includesServiceIds ?? []).length)
                    .map((x) => (
                      <Chip key={x.id} label={x.name} selected={d.includes.includes(x.id)} onPress={() => vm.toggleInclude(x.id)} />
                    ))}
                </View>
                <Text style={typography.caption}>Örn. “Saç + sakal” için Saç kesimi ve Sakal tıraşı'nı seç. Müşteri kombo ile içindekini birlikte seçemez.</Text>
              </View>
            ) : null}
            {d.id != null ? <Switcher label="Aktif" value={d.active} onChange={(v) => vm.patch({ active: v })} hint="Kapalıysa müşteriler görmez." /> : null}
          </>
        ) : null}
      </Sheet>
    </>
  );
}
