import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import React from 'react';
import { Image, Share, Text, View } from 'react-native';

import { Button, Card, ErrorView, Loading, Screen } from '../../components/ui';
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
      <Card style={s.qrCard}>
        <Text style={typography.heading}>{name}</Text>
        <Image source={{ uri: `${API_BASE_URL}/api/panel/qr?size=720&u=${encodeURIComponent(url)}`, headers: authHeader() }} style={s.qr} resizeMode="contain" />
        <Text style={[typography.caption, { textAlign: 'center' }]}>Müşteri bu kodu telefonla okutunca profilini görür ve randevu isteği gönderir.</Text>
      </Card>
      <Card style={{ gap: spacing.sm }}>
        <Text style={typography.eyebrow}>RANDEVU LİNKİN</Text>
        <Text selectable style={[typography.subtitle, { color: colors.green }]}>
          {url}
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button
            label="Kopyala"
            icon="copy-outline"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={async () => {
              await Clipboard.setStringAsync(url);
              markShared();
              notify('Kopyalandı', 'Linki Instagram biyografine ya da WhatsApp’a yapıştırabilirsin.');
            }}
          />
          <Button label="Paylaş" icon="share-outline" style={{ flex: 1 }} onPress={() => {
              markShared();
              void Share.share({ message: `${name} için online randevu isteği: ${url}` });
            }} />
        </View>
      </Card>
      <View style={s.tip}>
        <Ionicons name="bulb-outline" size={18} color={colors.warning} />
        <Text style={{ flex: 1, color: colors.warning }}>QR kodu ekranından görüntüleyip işletmeye asmak için çıktı alabilir ya da ekran görüntüsü alıp matbaaya gönderebilirsin.</Text>
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  qrCard: { alignItems: 'center', gap: spacing.md },
  qr: { width: 260, height: 260, backgroundColor: colors.surface },
  tip: { flexDirection: 'row', gap: 8, backgroundColor: colors.warningSoft, padding: spacing.md, borderRadius: radius.md },
}));
