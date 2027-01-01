import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { useSession } from '../context/SessionContext';
import { makeStyles, useTheme } from '../context/ThemeContext';
import { hm } from '../core/format';
import { hatirlatilacaklar, hatirlatmaAnahtari } from '../core/hatirlatma';
import { mapsLink } from '../core/location';
import { radius, spacing } from '../core/theme';
import { reminderMessage } from '../core/whatsapp';
import type { Appointment, PanelNotification } from '../models/types';
import { loadBusinessSummary, usePlan } from '../viewmodels/usePlan';
import { useSendReminder } from '../viewmodels/useSendReminder';
import { Button, Sheet } from './ui';

const kapatilanlar = new Set<string>();

type BizSummary = Awaited<ReturnType<typeof loadBusinessSummary>>;

const useStyles = makeStyles((colors, { typography, scheme }) => ({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  preview: {
    backgroundColor: scheme === 'dark' ? '#1B281E' : '#EDF7EE',
    borderColor: scheme === 'dark' ? '#2E4A34' : '#C8E4CB',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  previewLabel: {
    ...typography.eyebrow,
    color: scheme === 'dark' ? '#7CE09B' : '#1E6B38',
  },
  previewText: {
    ...typography.caption,
    color: colors.ink,
  },
}));

export function ReminderSheet({
  items,
  bildirimler,
  blocked,
  now,
  onSent,
}: {
  items: Appointment[];
  bildirimler: PanelNotification[];
  blocked: boolean;
  now: number;
  onSent: () => void;
}) {
  const { typography } = useTheme();
  const s = useStyles();
  const { session } = useSession();
  const plan = usePlan();
  const sendReminder = useSendReminder();
  const [, setTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [biz, setBiz] = useState<BizSummary | null>(null);

  // Otomatik WhatsApp müşteriye kendisi gidiyorsa (Pro ve hat açık) pencere gerekmez
  const liste = plan.ready && !(plan.whatsappAllowed && plan.whatsappAvailable)
    ? hatirlatilacaklar({
        bildirimler,
        randevular: items,
        kapatilan: kapatilanlar,
        staffId: session?.staffId ?? null,
        now,
      })
    : [];

  useEffect(() => {
    if (liste.length === 0) return;
    let alive = true;
    loadBusinessSummary()
      .then((b) => {
        if (alive) setBiz(b);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [liste.length]);

  const kapat = () => {
    for (const a of liste) kapatilanlar.add(hatirlatmaAnahtari(a));
    setTick((t) => t + 1);
  };

  const hatirlat = async (a: Appointment) => {
    setBusy(true);
    try {
      const updated = await sendReminder(a);
      if (updated) {
        kapatilanlar.add(hatirlatmaAnahtari(a));
        setTick((t) => t + 1);
        onSent();
      }
    } finally {
      setBusy(false);
    }
  };

  const first = liste[0];
  const previewMsg = first
    ? reminderMessage(
        first.customerName,
        session?.businessName ?? biz?.name,
        first.startTime,
        first.manageUrl,
        {
          locationUrl:
            biz?.latitude != null && biz?.longitude != null
              ? mapsLink(biz.latitude, biz.longitude)
              : null,
          reminderNote: biz?.reminderNote,
        },
      )
    : null;

  return (
    <Sheet
      visible={!blocked && liste.length > 0}
      title="Randevu yaklaşıyor"
      onClose={kapat}
      footer={<Button label="Şimdi değil" variant="ghost" onPress={kapat} disabled={busy} />}
    >
      <Text style={typography.caption}>Müşterine WhatsApp'tan hatırlat, mesaj hazır.</Text>
      {liste.map((a, index) => (
        <View key={a.id} style={s.card}>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={typography.subtitle} numberOfLines={1}>{a.customerName}</Text>
              <Text style={typography.caption} numberOfLines={1}>
                {hm(a.startTime)} · {a.services.map((x) => x.name).join(' + ')}
              </Text>
            </View>
            <Button label="Hatırlat" icon="logo-whatsapp" small disabled={busy} onPress={() => void hatirlat(a)} />
          </View>
          {index === 0 && previewMsg != null ? (
            <View style={s.preview}>
              <View style={s.previewHeader}>
                <Ionicons name="logo-whatsapp" size={14} color="#25D366" />
                <Text style={s.previewLabel}>Gönderilecek mesaj</Text>
              </View>
              <Text style={s.previewText} numberOfLines={5}>{previewMsg}</Text>
            </View>
          ) : null}
        </View>
      ))}
    </Sheet>
  );
}
