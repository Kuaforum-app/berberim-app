import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Text, View } from 'react-native';

import { BusinessInfoFields } from '../../components/BusinessInfoFields';
import { ProgressBar } from '../../components/FadeIn';
import { CoverAvatarEditor, WorksEditor } from '../../components/PhotoEditor';
import { ProfilePreview } from '../../components/ProfilePreview';
import { ServicesEditor } from '../../components/ServicesEditor';
import { Button, ErrorView, Loading, Screen } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { isPackage } from '../../core/combo';
import { confirm, notify } from '../../core/dialog';
import { setFlag, setupDoneKey } from '../../core/storage/prefs';
import { isValidPhoneValue } from '../../core/phone';
import { spacing } from '../../core/theme';
import { toast } from '../../core/toast';
import { useBusinessEditor } from '../../viewmodels/useBusinessEditor';
import { usePhotoSetup } from '../../viewmodels/usePhotoSetup';
import { useServices } from '../../viewmodels/useServices';
import { useSetup } from '../../viewmodels/useSetup';

/** Sihirbaz adımları (sırayla). */
const STEPS = [
  { key: 'info', title: 'İşletme bilgileri', short: 'Bilgiler', lead: 'Müşterinin seni bulacağı bilgiler: adres ve çalışma saatleri.' },
  { key: 'photos', title: 'Profil fotoğrafı', short: 'Fotoğraf', lead: 'Logon ya da kendi fotoğrafın. Müşteri seni bu fotoğrafla tanır.' },
  { key: 'services', title: 'Tek işlemler', short: 'Hizmetler', lead: 'Önce tek tek yaptığın işleri ve fiyatlarını gir: saç kesimi, sakal tıraşı gibi. En az bir tane.' },
  { key: 'packages', title: 'Paket işlemler', short: 'Paketler', lead: 'Birkaç işlemi tek fiyata sun (ör. Saç + sakal). Girdiğin işlemlere göre hazır öneriler aşağıda. İstemezsen atla.' },
  { key: 'media', title: 'Gönderilerini ekle', short: 'Gönderi', lead: 'Yaptığın işlerden ve işletmenden paylaşmak istediğin fotoğraf ve videolar. İşletme sayfanda müşterilerin görür.' },
  { key: 'preview', title: 'İşletme profilin', short: 'Profil', lead: 'Girdiğin bilgilerin hepsi burada. Eksik ya da yanlış bir şey varsa Geri ile dönüp düzelt.' },
] as const;

/**
 * İşletme kurulum sihirbazı: bilgiler → profil fotoğrafı → tek işlemler → paketler → fotoğraf/video → önizleme → Tamamla.
 * Her adım kaydedilince bir sonrakine kendiliğinden kayarak geçer; Geri ile önceki adıma dönülür.
 * İlk açılışta ilk eksik adımdan başlar.
 */
export function SetupScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const nav = useNavigation<any>();
  const { session } = useSession();
  const setup = useSetup();
  const info = useBusinessEditor();
  const photos = usePhotoSetup();
  const services = useServices();

  const [step, setStep] = useState<number | null>(null);
  const dir = useRef<1 | -1>(1);

  // İlk eksik adımdan başla (bir kez)
  useEffect(() => {
    if (step !== null || !setup.data) return;
    const idx = setup.next ? STEPS.findIndex((x) => x.key === setup.next!.key) : 0;
    setStep(Math.max(0, idx));
  }, [setup.data, setup.next, step]);

  const goTo = useCallback(
    (next: number) => {
      dir.current = next > (step ?? 0) ? 1 : -1;
      setStep(next);
    },
    [step],
  );

  const goHome = () => nav.reset({ index: 0, routes: [{ name: 'Tabs' }] });

  // Android geri tuşu: önceki adıma dön
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (step !== null && step > 0) {
          goTo(step - 1);
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [step, goTo]),
  );

  if (step === null || (info.loading && !info.business)) return <Loading label="Hazırlanıyor…" />;
  if (info.error && !info.business) return <ErrorView message={info.error} onRetry={info.reload} />;

  const current = STEPS[step];
  const activeServices = services.services.filter((x) => x.active).length;
  const packageCount = services.services.filter(isPackage).length;
  const mediaCount = photos.works.length + photos.videos.length;

  const LAST = STEPS.length - 1;

  async function next() {
    const key = current.key;
    if (key === 'info') {
      const f = info.form;
      if (!f) return;
      if (!isValidPhoneValue(f.phoneNumber, { landline: true })) return notify('Telefon', 'Müşterilerin ulaşabileceği geçerli bir telefon numarası yaz (ör. 553 180 41 87).');
      if (!f.address.trim()) return notify('Adres', 'İşletmenin adresini yaz; müşteri yol tarifini buradan alır.');
      if (await info.save()) goTo(step! + 1);
      return;
    }
    if (key === 'photos') {
      if (!photos.hasProfile) {
        const ok = await confirm(
          'Fotoğraf eksik',
          'Profil fotoğrafı olmadan devam edilsin mi? Fotoğraflı sayfalar daha çok randevu alır.',
          'Yine de devam et',
        );
        if (!ok) return;
      }
      goTo(step! + 1);
      return;
    }
    if (key === 'services') {
      if (activeServices === 0) return notify('Hizmet ekle', 'Müşteri hizmet seçmeden randevu isteyemez. En az bir tek işlem ekle.');
      goTo(step! + 1);
      return;
    }
    if (key === 'packages') {
      goTo(step! + 1);
      return;
    }
    if (key === 'media') {
      goTo(step! + 1);
      return;
    }
    // Tamamla
    if (session) await setFlag(setupDoneKey(session.businessId));
    toast('Profilin tamamlandı, müşterilerin randevu isteyebilir 🎉');
    goHome();
  }

  const nextLabel =
    current.key === 'info'
      ? 'Kaydet ve devam et'
      : current.key === 'packages'
        ? packageCount > 0
          ? 'Devam et'
          : 'Şimdilik atla'
        : current.key === 'media'
        ? mediaCount > 0
          ? 'Devam et'
          : 'Şimdilik atla'
        : current.key === 'preview'
          ? 'Tamamla'
          : 'Devam et';

  return (
    // key: her adımda kaydırma en üstten başlasın
    <Screen
      key={current.key}
      footer={
        <View style={s.foot}>
          {step > 0 ? (
            <Button label="Geri" icon="arrow-back-outline" variant="ghost" onPress={() => goTo(step - 1)} style={{ flex: 1 }} />
          ) : (
            <Button label="Sonra" variant="ghost" onPress={goHome} style={{ flex: 1 }} />
          )}
          <Button
            label={nextLabel}
            icon={step === LAST ? 'checkmark-done-outline' : 'arrow-forward-outline'}
            onPress={next}
            loading={current.key === 'info' && info.busy}
            style={{ flex: 2 }}
          />
        </View>
      }
    >
      {/* Adım göstergesi */}
      <View style={{ gap: spacing.sm }}>
        <View style={s.dots}>
          {STEPS.map((x, i) => (
            <View key={x.key} style={s.dotItem}>
              <View style={[s.dot, i < step && s.dotDone, i === step && s.dotNow]}>
                {i < step ? <Ionicons name="checkmark" size={14} color={colors.onBrand} /> : <Text style={[s.dotText, i === step && { color: colors.onBrand }]}>{i + 1}</Text>}
              </View>
              <Text style={[s.dotLabel, i === step && { color: colors.ink, fontWeight: '600' }]}>{x.short}</Text>
            </View>
          ))}
        </View>
        <ProgressBar value={(step + 1) / STEPS.length} color={colors.brand2} track={colors.border} height={6} />
      </View>

      {/* Adım içeriği: ileri giderken sağdan, geri dönerken soldan kayar */}
      <StepPane key={current.key} dir={dir.current}>
        <View style={{ gap: 4 }}>
          <Text style={typography.eyebrow}>
            ADIM {step + 1} / {STEPS.length}
          </Text>
          <Text style={typography.title}>{current.title}</Text>
          <Text style={typography.caption}>{current.lead}</Text>
        </View>

        {current.key === 'info' ? <BusinessInfoFields vm={info} skipKnown /> : null}

        {current.key === 'photos' ? photos.business ? <CoverAvatarEditor vm={photos} /> : <Loading /> : null}

        {current.key === 'services' ? <ServicesEditor vm={services} suggestions section="singles" /> : null}

        {current.key === 'packages' ? <ServicesEditor vm={services} section="packages" /> : null}

        {current.key === 'media' ? <WorksEditor vm={photos} numbered={false} /> : null}

        {current.key === 'preview' ? <ProfilePreview /> : null}
      </StepPane>
    </Screen>
  );
}

/** Her adım açıldığında kendi animasyonuyla kayarak gelir (dir: 1 sağdan, -1 soldan). */
function StepPane({ dir, children }: { dir: 1 | -1; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v]);
  return (
    <Animated.View
      style={{
        gap: spacing.md,
        opacity: v,
        transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [dir * 48, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  foot: { flexDirection: 'row', gap: spacing.sm },
  dots: { flexDirection: 'row', justifyContent: 'space-between' },
  dotItem: { alignItems: 'center', gap: 4, flex: 1 },
  dot: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.neutralSoft, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.brand2 },
  dotNow: { backgroundColor: colors.brand2, transform: [{ scale: 1.1 }] },
  dotText: { ...typography.valueSm, color: colors.muted },
  dotLabel: { ...typography.eyebrow, color: colors.muted },
}));
