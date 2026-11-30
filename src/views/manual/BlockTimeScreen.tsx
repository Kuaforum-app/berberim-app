import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button, Chip, Field, Sheet, SectionTitle } from '../../components/ui';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { dayLong, dayNumber, dayShort } from '../../core/format';
import { spacing } from '../../core/theme';
import { useBlockTime, SURELER } from '../../viewmodels/useBlockTime';

const ADIMLAR = ['gun', 'saat', 'sure'] as const;

export function BlockTimeSheet({ date, onClose, onDone }: { visible: boolean; date?: string; onClose: () => void; onDone?: () => void }) {
  const { colors, typography } = useTheme();
  const vm = useBlockTime(date, onClose);
  const s = useStyles();

  // BAŞARI SAYFASİ - en başta ayrı return
  if (vm.step === 'bitti' && vm.sonuc) {
    return (
      <Sheet
        visible
        title="Saatler kapatıldı"
        onClose={() => { onDone?.(); onClose(); }}
        footer={
          <View style={s.footerRow}>
            <Button
              label="Bitti"
              onPress={() => { onDone?.(); onClose(); }}
              style={{ flex: 1 }}
            />
            <Button
              label="Bir tane daha kapat"
              variant="secondary"
              onPress={vm.yeniden}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <View style={s.successContainer}>
          <View style={s.successCircle}>
            <Ionicons name="checkmark" size={28} color={colors.onBrand} />
          </View>
          <Text style={[s.successTitle, { color: colors.ink }]}>Saatler kapatıldı</Text>
          <View style={s.successCard}>
            <Text style={[typography.body, { color: colors.muted }]}>{dayLong(vm.sonuc.date)}</Text>
            <Text style={[s.successTime, { color: colors.ink }]}>
              {vm.sonuc.from} - {vm.sonuc.to}
            </Text>
            <Text style={[typography.caption, s.successDesc, { color: colors.muted }]}>
              Bu aralık randevuya kapatıldı. Müşterilerin bu saatleri seçemez.
            </Text>
          </View>
        </View>
      </Sheet>
    );
  }

  const adimNo = ADIMLAR.indexOf(vm.step as (typeof ADIMLAR)[number]) + 1;

  const footerContent = (() => {
    if (vm.step === 'gun') {
      return (
        <Button
          label="Devam"
          onPress={vm.ileri}
          style={s.footerButton}
        />
      );
    }
    return (
      <View style={s.footerRow}>
        <Button
          label="Geri"
          variant="secondary"
          onPress={vm.geri}
          style={{ flex: 1 }}
        />
        <Button
          label={vm.step === 'sure' ? 'Saatleri kapat' : 'Devam'}
          onPress={vm.step === 'sure' ? vm.submit : vm.ileri}
          loading={vm.busy}
          disabled={vm.step === 'saat' && vm.saatler.length === 0}
          style={{ flex: 2 }}
        />
      </View>
    );
  })();

  return (
    <Sheet
      visible
      title="Saat blokla"
      onClose={onClose}
      footer={footerContent}
    >
      {/* Adım göstergesi */}
      <View style={s.stepIndicator}>
        <Text style={[typography.caption, { color: colors.muted }]}>Adım {adimNo}/3</Text>
        <View style={s.stepDots}>
          {ADIMLAR.map((adim, idx) => (
            <View
              key={adim}
              style={[
                s.stepDot,
                idx < adimNo - 1 ? s.stepDotDone : idx === adimNo - 1 ? s.stepDotActive : s.stepDotEmpty,
              ]}
            />
          ))}
        </View>
      </View>

      {/* Personel seçimi - sadece sahip ve 1. adımda */}
      {vm.isOwner && vm.staff.length > 1 && vm.step === 'gun' && (
        <View style={s.section}>
          <SectionTitle title="Kimin için?" />
          <View style={s.chipRow}>
            <Chip
              label="Tüm işletme"
              selected={vm.staffId === null}
              onPress={() => vm.setStaffId(null)}
            />
            {vm.staff.map((st) => (
              <Chip
                key={st.id}
                label={st.fullName}
                selected={vm.staffId === st.id}
                onPress={() => vm.setStaffId(st.id)}
              />
            ))}
          </View>
        </View>
      )}

      {/* 1. ADIM: Hangi gün? */}
      {vm.step === 'gun' && (
        <View style={s.section}>
          <SectionTitle title="Hangi gün?" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.dayScrollContent}>
            {vm.days.map((d) => (
              <Chip
                key={d}
                label={`${dayShort(d)} ${dayNumber(d)}`}
                selected={d === vm.date}
                onPress={() => vm.setDate(d)}
              />
            ))}
          </ScrollView>
          <Text style={[typography.caption, { color: colors.muted, marginTop: spacing.sm }]}>
            {dayLong(vm.date)}
          </Text>
        </View>
      )}

      {/* 2. ADIM: Saat kaçta başlasın? */}
      {vm.step === 'saat' && (
        <View style={s.section}>
          <SectionTitle title="Saat kaçta başlasın?" />
          <Text style={[typography.caption, { color: colors.muted, marginBottom: spacing.sm }]}>
            {dayLong(vm.date)}
          </Text>
          {vm.saatler.length === 0 ? (
            <Text style={typography.caption}>Bugün için kapatılacak saat kalmadı. Başka bir gün seç.</Text>
          ) : (
            <View style={s.chipRow}>
              {vm.saatler.map((t) => (
                <Chip
                  key={t}
                  label={t}
                  selected={vm.from === t}
                  onPress={() => vm.setFrom(t)}
                />
              ))}
            </View>
          )}
        </View>
      )}

      {/* 3. ADIM: Ne kadar sürecek? */}
      {vm.step === 'sure' && (
        <View style={s.section}>
          <SectionTitle title="Kaç saat meşgulsün?" />
          <View style={s.chipRow}>
            {SURELER.map((opt) => (
              <Chip
                key={opt.dk ?? 'max'}
                label={opt.label}
                selected={vm.sure === opt.dk}
                onPress={() => vm.setSure(opt.dk)}
              />
            ))}
          </View>

          {vm.bitisler.length > 0 && (
            <>
              <SectionTitle title="Ya da kaça kadar?" />
              <View style={s.chipRow}>
                {vm.bitisler.map((t) => (
                  <Chip
                    key={t}
                    label={t}
                    selected={vm.to === t}
                    onPress={() => vm.setBitis(t)}
                  />
                ))}
              </View>
            </>
          )}

          {/* Özet kartı */}
          <View style={s.summary}>
            <Text style={[typography.body, { color: colors.muted }]}>{dayLong(vm.date)}</Text>
            <Text style={[s.summaryTime, { color: colors.ink }]}>
              {vm.from} - {vm.to}
            </Text>
          </View>

          <Field
            label="Neden (isteğe bağlı)"
            value={vm.reason}
            onChangeText={vm.setReason}
            placeholder="Örn. yemek molası, izin"
          />
        </View>
      )}
    </Sheet>
  );
}

const useStyles = makeStyles((colors) => ({
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  stepDots: {
    flexDirection: 'row',
    gap: 6,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stepDotDone: {
    backgroundColor: colors.green,
  },
  stepDotActive: {
    backgroundColor: colors.green,
  },
  stepDotEmpty: {
    backgroundColor: colors.border,
  },
  section: {
    gap: spacing.md,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayScrollContent: {
    gap: 8,
    paddingBottom: spacing.xs,
  },
  summary: {
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: spacing.xs,
  },
  summaryTime: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  footerButton: {
    minHeight: 50,
  },
  footerRow: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
  successContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
  },
  successCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
  },
  successCard: {
    width: '100%',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  successTime: {
    textAlign: 'center',
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  successDesc: {
    textAlign: 'center',
    marginTop: spacing.sm,
  },
}));
