import React, { useState } from 'react';
import { Text, View } from 'react-native';

import { useSession } from '../context/SessionContext';
import { useTheme } from '../context/ThemeContext';
import { hm } from '../core/format';
import { hatirlatilacaklar, hatirlatmaAnahtari } from '../core/hatirlatma';
import type { Appointment, PanelNotification } from '../models/types';
import { usePlan } from '../viewmodels/usePlan';
import { useSendReminder } from '../viewmodels/useSendReminder';
import { Button, Sheet } from './ui';

const kapatilanlar = new Set<string>();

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
  const { session } = useSession();
  const plan = usePlan();
  const sendReminder = useSendReminder();
  const [, setTick] = useState(0);
  const [busy, setBusy] = useState(false);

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

  return (
    <Sheet
      visible={!blocked && liste.length > 0}
      title="Randevu yaklaşıyor"
      onClose={kapat}
      footer={<Button label="Şimdi değil" variant="ghost" onPress={kapat} disabled={busy} />}
    >
      <Text style={typography.caption}>Müşterine WhatsApp'tan hatırlat, mesaj hazır.</Text>
      {liste.map((a) => (
        <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={typography.subtitle} numberOfLines={1}>{a.customerName}</Text>
            <Text style={typography.caption} numberOfLines={1}>
              {hm(a.startTime)} · {a.services.map((x) => x.name).join(' + ')}
            </Text>
          </View>
          <Button label="Hatırlat" icon="logo-whatsapp" small disabled={busy} onPress={() => void hatirlat(a)} />
        </View>
      ))}
    </Sheet>
  );
}
