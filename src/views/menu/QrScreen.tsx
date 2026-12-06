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

  const qrImageUrl = `${API_BASE_URL}/api/panel/qr?size=720&u=${encodeURIComponent(url)}`;

  return (
    <Screen>
      {session && !session.businessPublished ? (
        <View style={[s.notice, { backgroundColor: colors.dangerSoft }]}>
          <Ionicons name="eye-off-outline" size={18} color={colors.danger} />
          <Text style={{ flex: 1, color: colors.danger }}>Sayfan şu an müşterilere kapalı. Açılması için destekle iletişime geç.</Text>
        </View>
      ) : null}

      {/* Poster Frame QR Card */}
      <View style={s.posterCard}>
        <View style={s.badge}>Randevu İçin Okutun</View>
        <Text style={s.businessName}>{name}</Text>
        <View style={s.qrFrame}>
          {qrState === 'error' ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}>
              <Text style={[typography.caption, { textAlign: 'center' }]}>QR kod yüklenemedi.</Text>
              <Button label="Tekrar dene" icon="refresh" variant="secondary" small onPress={() => { setQrState('loading'); setQrTry((n) => n + 1); }} />
            </View>
          ) : (
            <Image
              key={qrTry}
              source={{ uri: qrImageUrl, headers: authHeader() }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
              accessibilityLabel="İşletmenin randevu QR kodu"
              onLoad={() => setQrState('ok')}
              onError={() => setQrState('error')}
            />
          )}
          {qrState === 'loading' ? <ActivityIndicator style={{ position: 'absolute', alignSelf: 'center', top: '45%' }} color={colors.brand2} /> : null}
        </View>
        <Text style={s.domainBadge}>hadibakima.com/b/{name.toLowerCase().replace(/\s+/g, '-')}</Text>
        <View style={s.posterActions}>
          <Button
            label="Afiş İndir"
            icon="download-outline"
            variant="secondary"
            small
            style={{ flex: 1 }}
            onPress={async () => {
              markShared();
              try {
                await Share.share({ message: `Randevu afişi: ${qrImageUrl}`, url: qrImageUrl });
              } catch {
                notify('Paylaşılamadı', 'Afiş paylaşılırken bir sorun oluştu.');
              }
            }}
          />
          <Button
            label="Paylaş"
            icon="share-outline"
            small
            style={{ flex: 1 }}
            onPress={() => {
              markShared();
              void Share.share({ message: `${name} için online randevu isteği: ${url}` });
            }}
          />
        </View>
      </View>

      {/* WhatsApp Greeting Card with Inline Copy */}
      <View style={s.whatsappCard}>
        <View style={s.whatsappHeader}>
          <Text style={s.eyebrow}>WhatsApp Karşılama</Text>
          <Text style={s.copyBadge} accessibilityRole="button" accessibilityLabel="Karşılama mesajını kopyala" onPress={() => void copyWelcome()}>Kopyala</Text>
        </View>
        <View style={s.messageBox}>
          <Text selectable style={typography.body}>{welcomeText()}</Text>
        </View>
      </View>

      <View style={s.tip}>
        <Ionicons name="bulb-outline" size={18} color={colors.warning} />
        <Text style={{ flex: 1, color: colors.warning }}>QR kodu ekranından görüntüleyip işletmeye asmak için çıktı alabilir ya da ekran görüntüsü alıp matbaaya gönderebilirsin.</Text>
      </View>
    </Screen>
  );

  function welcomeText() {
    return `${name} 👋\nMerhaba, hoş geldiniz! Randevunuzu buradan saniyeler içinde alabilirsiniz:\n${url}`;
  }

  async function copyWelcome() {
    await Clipboard.setStringAsync(welcomeText());
    markShared();
    notify('Kopyalandı', 'Karşılama mesajı WhatsApp Business\'a yapıştırmaya hazır.');
  }
}

const useStyles = makeStyles((colors, { typography }) => ({
  notice: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  posterCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  badge: {
    backgroundColor: colors.brand2 + '15', // brand-soft equivalent
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  businessName: {
    ...typography.display,
    fontSize: 22,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  qrFrame: {
    width: 220,
    height: 220,
    borderWidth: 2,
    borderColor: colors.brand2,
    borderRadius: radius.xl,
    padding: spacing.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  domainBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand2,
  },
  posterActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    marginTop: spacing.xs,
  },
  whatsappCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  whatsappHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    ...typography.eyebrow,
    color: colors.muted,
  },
  copyBadge: {
    ...typography.eyebrow,
    fontSize: 12,
    backgroundColor: colors.brand2 + '15',
    color: colors.brand2,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  messageBox: {
    backgroundColor: colors.soft,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  sectionWrapper: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  tip: {
    flexDirection: 'row',
    gap: spacing.xs,
    backgroundColor: colors.warningSoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },
}));
