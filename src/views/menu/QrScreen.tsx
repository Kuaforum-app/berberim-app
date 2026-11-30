import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Share, Text, View } from 'react-native';

import { Button, ErrorView, Loading, Screen, SectionTitle } from '../../components/ui';
import { API_BASE_URL } from '../../core/config';
import { authHeader } from '../../core/api/client';
import { notify } from '../../core/dialog';
import { qrSharedKey, setFlag } from '../../core/storage/prefs';
import { radius, spacing } from '../../core/theme';
import { useSession } from '../../context/SessionContext';
import { makeStyles, useTheme } from '../../context/ThemeContext';
import { useQr } from '../../viewmodels/useQr';

export function QrScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const { url, loading, error, reload, name } = useQr();
  const { session } = useSession();
  // Kurulum listesindeki "QR kodunu paylaş" adımı: kopyalayınca veya paylaşınca tamamlanır
  const markShared = () => {
    if (session) void setFlag(qrSharedKey(session.businessId));
  };
  const [qrState, setQrState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [qrTry, setQrTry] = useState(0);
  if (loading) return <Loading />;
  if (error || !url) return <ErrorView message={error ?? 'Bağlantı alınamadı.'} onRetry={reload} />;

  return (
    <Screen>
      {session && !session.businessPublished ? (
        <View style={[s.tip, { backgroundColor: colors.dangerSoft }]}>
          <Ionicons name="eye-off-outline" size={18} color={colors.danger} />
          <Text style={{ flex: 1, color: colors.danger }}>Sayfan şu an müşterilere kapalı. Açılması için destekle iletişime geç.</Text>
        </View>
      ) : null}
      <View style={s.qrCard}>
        <Text style={s.businessName}>{name}</Text>
        <View style={s.qr}>
          {qrState === 'error' ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}>
              <Text style={[typography.caption, { textAlign: 'center' }]}>QR kod yüklenemedi.</Text>
              <Button label="Tekrar dene" icon="refresh" variant="secondary" small onPress={() => { setQrState('loading'); setQrTry((n) => n + 1); }} />
            </View>
          ) : (
            <Image
              key={qrTry}
              source={{ uri: `${API_BASE_URL}/api/panel/qr?size=720&u=${encodeURIComponent(url)}`, headers: authHeader() }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
              accessibilityLabel="İşletmenin randevu QR kodu"
              onLoad={() => setQrState('ok')}
              onError={() => setQrState('error')}
            />
          )}
          {qrState === 'loading' ? <ActivityIndicator style={{ position: 'absolute', alignSelf: 'center', top: '45%' }} color={colors.green} /> : null}
        </View>
        <Text style={[typography.caption, { textAlign: 'center' }]}>Müşteri bu kodu telefonla okutunca profilini görür ve randevu isteği gönderir.</Text>
      </View>
      <View style={s.sectionWrapper}>
        <SectionTitle title="Randevu linkin" />
        <Text selectable style={[typography.body, { fontWeight: '700', color: colors.green }]}>
          {url}
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button
            label="Kopyala"
            icon="copy-outline"
            variant="secondary"
            small
            style={{ flex: 1 }}
            onPress={async () => {
              await Clipboard.setStringAsync(url);
              markShared();
              notify('Kopyalandı', 'Linki Instagram biyografine ya da WhatsApp’a yapıştırabilirsin.');
            }}
          />
          <Button label="Paylaş" icon="share-outline" small style={{ flex: 1 }} onPress={() => {
              markShared();
              void Share.share({ message: `${name} için online randevu isteği: ${url}` });
            }} />
        </View>
      </View>
      <WhatsappWelcome name={name} url={url} />
      <View style={s.tip}>
        <Ionicons name="bulb-outline" size={18} color={colors.warning} />
        <Text style={{ flex: 1, color: colors.warning }}>QR kodu ekranından görüntüleyip işletmeye asmak için çıktı alabilir ya da ekran görüntüsü alıp matbaaya gönderebilirsin.</Text>
      </View>
    </Screen>
  );
}

/**
 * WhatsApp Business karşılama mesajı: işletmeye yazan herkese randevu linki otomatik gider.
 * Bot ya da API yok; sahip metni kopyalayıp WhatsApp Business'a kendisi yapıştırır.
 */
function WhatsappWelcome({ name, url }: { name: string; url: string }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  // İşletme adı ekle çekimlenmez ("jador'na" olmasın): ayrı başlık satırı. Link kendi satırında, bölünmesin.
  const welcome = `${name} 👋\nMerhaba, hoş geldiniz! Randevunuzu buradan saniyeler içinde alabilirsiniz:\n${url}`;
  const quick = `Randevu için buraya dokunun, uygun saati seçin: ${url}`;
  const copy = async (text: string, what: string) => {
    await Clipboard.setStringAsync(text);
    notify('Kopyalandı', `${what} WhatsApp Business'a yapıştırmaya hazır.`);
  };
  const steps = [
    'WhatsApp Business’ı aç → Araçlar (Ayarlar → İşletme araçları).',
    'Karşılama mesajı → aç → mesajı sil, kopyaladığın metni yapıştır → Kaydet.',
    'İstersen Hızlı yanıtlar → yeni → kısayol “/randevu” → ikinci metni yapıştır.',
  ];
  return (
    <View style={s.sectionWrapper}>
      <SectionTitle title="WhatsApp karşılama mesajı" />
      <Text style={typography.caption}>
        Sana WhatsApp'tan yazan her müşteriye randevu linkin otomatik gitsin. Yalnız WhatsApp Business'ta var; normal WhatsApp'ta bu ayar yok.
      </Text>
      <View style={{ backgroundColor: colors.soft, borderRadius: radius.md, padding: spacing.md }}>
        <Text selectable style={typography.body}>{welcome}</Text>
      </View>
      <Button label="Karşılama mesajını kopyala" icon="copy-outline" small onPress={() => void copy(welcome, 'Karşılama mesajı')} />
      {steps.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Text style={[typography.caption, { color: colors.green, fontWeight: '800', width: 18 }]}>{i + 1}.</Text>
          <Text style={[typography.caption, { flex: 1 }]}>{t}</Text>
        </View>
      ))}
      <Button label="/randevu hızlı yanıtını kopyala" icon="flash-outline" variant="secondary" small onPress={() => void copy(quick, 'Hızlı yanıt')} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  qrCard: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  qr: { width: 240, height: 240, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.sm, overflow: 'hidden' },
  businessName: { fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  sectionWrapper: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md, gap: spacing.sm },
  tip: { flexDirection: 'row', gap: 8, backgroundColor: colors.warningSoft, padding: spacing.md, borderRadius: radius.md },
}));
