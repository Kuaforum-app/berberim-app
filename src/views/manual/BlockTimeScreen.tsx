import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button, Card, Chip, Field, Sheet } from '../../components/ui';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { dayLong, dayNumber, dayShort } from '../../core/format';
import { radius, spacing } from '../../core/theme';
import { useBlockTime, SURELER } from '../../viewmodels/useBlockTime';

const ADIMLAR = ['gun', 'saat', 'sure'] as const;

export function BlockTimeSheet({ visible, date, onClose, onDone }: { visible: boolean; date?: string; onClose: () => void; onDone?: () => void }) {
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
            <Ionicons name="checkmark" size={36} color={colors.onBrand} />
          </View>
          <Text style={[typography.title, s.successTitle, { color: colors.ink }]}>Saatler kapatıldı</Text>
          <Card style={s.successCard}>
            <Text style={[typography.body, { color: colors.muted }]}>{dayLong(vm.sonuc.date)}</Text>
            <Text style={[typography.display, s.successTime, { color: colors.ink }]}>
              {vm.sonuc.from} - {vm.sonuc.to}
            </Text>
            <Text style={[typography.caption, s.successDesc, { color: colors.muted }]}>
              Bu aralık randevuya kapatıldı. Müşterilerin bu saatleri seçemez.
            </Text>
          </Card>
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
          <Text style={typography.heading}>Kimin için?</Text>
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
          <Text style={typography.heading}>Hangi gün?</Text>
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
          <Text style={typography.heading}>Saat kaçta başlasın?</Text>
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
          <Text style={typography.heading}>Kaç saat meşgulsün?</Text>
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
              <Text style={typography.heading}>Ya da kaça kadar?</Text>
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
          <Card style={s.summaryCard}>
            <Text style={[typography.body, { color: colors.muted }]}>{dayLong(vm.date)}</Text>
            <Text style={[typography.display, s.summaryTime, { color: colors.ink }]}>
              {vm.from} - {vm.to}
            </Text>
          </Card>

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

const useStyles = makeStyles((colors, { typography, shadow, scheme }) => ({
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
    width: 10,
    height: 10,
    borderRadius: 5,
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
  summaryCard: {
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
  },
  summaryTime: {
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
    gap: spacing.xl,
  },
  successCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  successTitle: {
    textAlign: 'center',
    fontWeight: '700',
  },
  successCard: {
    width: '100%',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  successTime: {
    textAlign: 'center',
  },
  successDesc: {
    textAlign: 'center',
    marginTop: spacing.sm,
  },
}));
