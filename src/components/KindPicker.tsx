import React from 'react';
import { Text, View } from 'react-native';

import { makeStyles } from '../context/ThemeContext';
import { AUDIENCE_OPTIONS, CATEGORY_OPTIONS } from '../core/businessKind';
import type { Palette } from '../core/theme';
import type { BusinessAudience, BusinessCategory } from '../models/types';
import { Chip } from './ui';

/**
 * İşletme türü (Kuaför / Güzellik salonu / Masaj ve spa) ve kitlesi (Kadın / Erkek / Kadın ve erkek).
 * Web'deki "Randevu al" listesi bu iki seçime göre süzülür. Kayıt ekranı ve işletme bilgileri kullanır.
 */
export function KindPicker({
  category,
  audience,
  onCategory,
  onAudience,
  categoryError,
  audienceError,
}: {
  category: BusinessCategory | null;
  audience: BusinessAudience | null;
  onCategory: (v: BusinessCategory) => void;
  onAudience: (v: BusinessAudience) => void;
  categoryError?: string;
  audienceError?: string;
}) {
  const s = useStyles();
  return (
    <>
      <View style={s.group}>
        <Text style={s.label}>İşletme türü</Text>
        <View style={s.wrap} accessibilityRole="radiogroup">
          {CATEGORY_OPTIONS.map((o) => (
            <Chip key={o.value} label={o.label} selected={category === o.value} onPress={() => onCategory(o.value)} />
          ))}
        </View>
        {categoryError ? <Text style={s.error}>{categoryError}</Text> : null}
      </View>
      <View style={s.group}>
        <Text style={s.label}>Kime hizmet veriyorsun?</Text>
        <View style={s.wrap} accessibilityRole="radiogroup">
          {AUDIENCE_OPTIONS.map((o) => (
            <Chip key={o.value} label={o.label} selected={audience === o.value} onPress={() => onAudience(o.value)} />
          ))}
        </View>
        {audienceError ? <Text style={s.error}>{audienceError}</Text> : null}
      </View>
    </>
  );
}

const useStyles = makeStyles((colors: Palette) => ({
  group: { gap: 6 },
  label: { fontSize: 14, fontWeight: '700', color: colors.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { color: colors.danger, fontSize: 13 },
}));
