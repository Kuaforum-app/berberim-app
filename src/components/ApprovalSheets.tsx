import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '../context/ThemeContext';
import { hm, minutesText, money, shiftTime, relativeDay } from '../core/format';
import type { ApprovalFlow } from '../viewmodels/useApprovalFlow';
import { Button, Chip, DurationStepper, Field, Sheet, Switcher } from './ui';

const REASONS = ['Bu saat dolu', 'O gün kapalıyız', 'Bu hizmeti vermiyoruz', 'Başka saat daha uygun'];

/** Onayla (süre seç) ve Reddet (neden seç) alt panelleri. */
export function ApprovalSheets({ flow }: { flow: ApprovalFlow }) {
  const { colors, typography } = useTheme();
  const a = flow.approving;
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (flow.rejecting) setReason('');
  }, [flow.rejecting]);

  return (
    <>
      <Sheet
        visible={!!a}
        title="İsteği onayla"
        onClose={flow.cancelApprove}
        footer={<Button label="Onayla" icon="checkmark" onPress={flow.confirmApprove} loading={flow.busy} />}
      >
        {a ? (
          <>
            <View style={{ gap: 2 }}>
              <Text style={typography.subtitle}>{a.customerName}</Text>
              <Text style={typography.caption}>
                {relativeDay(a.startTime.slice(0, 10))} · {hm(a.startTime)} · {a.services.map((x) => x.name).join(', ')}
              </Text>
              {a.totalPrice > 0 ? <Text style={typography.caption}>Tahmini tutar {money(a.totalPrice)}</Text> : null}
            </View>
            {flow.isOwner && flow.staffOptions.length > 0 ? (
              <>
                <Text style={[typography.body, { fontWeight: '700' }]}>
                  Personel{a.staffAssigned === false ? ' (müşteri "fark etmez" dedi, sen seç)' : ''}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {flow.staffOptions.map((o) => (
                    <Chip
                      key={o.id}
                      label={o.free === false ? `${o.fullName} · dolu` : o.free === null ? `${o.fullName} …` : o.fullName}
                      selected={flow.staffId === o.id}
                      disabled={o.free === false}
                      onPress={() => flow.setStaffId(o.id)}
                    />
                  ))}
                </View>
                {flow.staffOptions.every((o) => o.free === false) ? (
                  <Text style={{ color: colors.danger }}>Bu saatte bu süre için boş personel yok. Süreyi kısaltın ya da isteği reddedin.</Text>
                ) : null}
              </>
            ) : null}
            <Text style={[typography.body, { fontWeight: '700' }]}>Randevu süresi</Text>
            <DurationStepper value={flow.duration} onChange={flow.setDuration} />
            <Text style={[typography.caption, { textAlign: 'center' }]}>
              {hm(a.startTime)} – {shiftTime(hm(a.startTime), flow.duration)} ({minutesText(flow.duration)}) · Önerilen: {minutesText(a.suggestedDurationMinutes)}
            </Text>
          </>
        ) : null}
      </Sheet>

      <Sheet
        visible={!!flow.rejecting}
        title="Başka saat iste"
        onClose={flow.cancelReject}
        footer={<Button label={flow.fillSlot ? 'Reddet ve saate müşteri yaz' : flow.rejecting?.customerPhone ? 'Reddet ve link gönder' : 'Reddet'} onPress={() => flow.confirmReject(reason)} loading={flow.busy} />}
      >
        <Text style={typography.caption}>
          {flow.rejecting?.customerPhone
            ? 'Müşteriye WhatsApp’tan aynı hizmetlerle yeni saat seçme linki gönderilir. Neden yazarsan müşteri de görür, istersen boş bırak.'
            : 'Bu müşterinin telefonu yok: istek reddedilir ama müşteriye link gönderilemez. Neden yazarsan müşteri randevu sayfasında görür.'}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {REASONS.map((r) => (
            <Chip key={r} label={r} selected={reason === r} onPress={() => setReason(reason === r ? '' : r)} />
          ))}
        </View>
        <Field label="Neden (isteğe bağlı)" value={reason} onChangeText={setReason} placeholder="Kısa bir açıklama" multiline />
        <Switcher
          label="Bu saate kendi müşterimi yazacağım"
          value={flow.fillSlot}
          onChange={flow.setFillSlot}
          hint="İstek reddedilince elle randevu bu saatle açılır."
        />
      </Sheet>
    </>
  );
}
