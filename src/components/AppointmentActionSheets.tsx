import React from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';

import { useSession } from '../context/SessionContext';
import { useTheme } from '../context/ThemeContext';
import { notify } from '../core/dialog';
import { hm, relativeDay } from '../core/format';
import { openWhatsapp, reminderMessage } from '../core/whatsapp';
import * as panel from '../services/panelService';
import type { useAppointmentActions } from '../viewmodels/useAppointmentActions';
import { Button, Chip, Sheet } from './ui';
import { DayChip, MoreDaysChip } from './DayChip';

/**
 * Randevu işlemleri (Bugün'de basılı tutunca, Takvim'de dokununca açılır) + başka saate taşıma penceresi.
 * İşlemler: ara, WhatsApp'tan hatırlat, tamamlandı, gelmedi, başka saate taşı, iptal.
 */
export function AppointmentActionSheets({ act }: { act: ReturnType<typeof useAppointmentActions> }) {
  const { typography, colors } = useTheme();
  const { session } = useSession();
  const a = act.selected;
  const open = a && (a.status === 'CONFIRMED' || a.status === 'PENDING');
  // "Tamamla" / "Gelmedi" ancak randevunun başlangıç saati geldiğinde görünür (pencerenin kendisi aynı kalır).
  const started = !!a && new Date(a.startTime).getTime() <= Date.now();

  const remind = async () => {
    if (!a) return;
    const ok = await openWhatsapp(a.customerPhone, reminderMessage(a.customerName, session?.businessName, a.startTime, a.manageUrl));
    if (!ok) {
      notify('WhatsApp açılamadı', 'Müşterinin telefon numarası yok ya da geçersiz.');
      return;
    }
    // Satırda "Hatırlatıldı" görünsün; işaretlenemezse (ör. eski sunucu) sessiz geç.
    if (a.status === 'CONFIRMED') panel.markReminded(a.id).then(act.onReminded, () => undefined);
  };

  return (
    <>
      <Sheet visible={!!a} title={a?.customerName ?? ''} onClose={() => act.select(null)}>
        {a ? (
          <>
            <Text style={typography.caption}>
              {hm(a.startTime)} – {hm(a.endTime)} · {a.services.map((x) => x.name).join(', ')}
            </Text>
            {a.proposedStartTime ? (
              <Text style={[typography.caption, { color: colors.brand2, fontWeight: '600' }]}>
                Yeni saat önerildi: {relativeDay(a.proposedStartTime.slice(0, 10))} {hm(a.proposedStartTime)}
                {a.proposedStaffName && a.proposedStaffId !== a.staffId ? ` · ${a.proposedStaffName}` : ''} · müşteri yanıtı bekleniyor
              </Text>
            ) : null}
            {a.customerPhone ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button label="Ara" icon="call-outline" variant="secondary" small onPress={() => void Linking.openURL(`tel:${a.customerPhone}`)} style={{ flex: 1 }} />
                {a.status === 'CONFIRMED' ? (
                  <Button label="Hatırlat" icon="logo-whatsapp" variant="secondary" small onPress={() => void remind()} style={{ flex: 1 }} />
                ) : null}
              </View>
            ) : null}
            {open ? (
              <>
                {a.status === 'CONFIRMED' && started ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button label="Tamamla" icon="checkmark-done" small onPress={() => act.setStatus(a, 'COMPLETED')} loading={act.busy} style={{ flex: 1 }} />
                    <Button label="Gelmedi" variant="ghost" small onPress={() => act.setStatus(a, 'NO_SHOW')} disabled={act.busy} style={{ flex: 1 }} />
                  </View>
                ) : null}
                {a.staffAssigned === false ? (
                  <Text style={typography.caption}>Müşteri personel seçmedi; taşımak için önce istekler ekranında onaylarken personel seç.</Text>
                ) : a.proposedStartTime ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button label="Öneriyi tekrar gönder" icon="logo-whatsapp" variant="secondary" small onPress={() => act.resendProposal(a)} disabled={act.busy} style={{ flex: 1 }} />
                    <Button label="Öneriyi geri çek" variant="ghost" small onPress={() => act.cancelProposal(a)} disabled={act.busy} style={{ flex: 1 }} />
                  </View>
                ) : (
                  <Button label="Saati değiştir" variant="secondary" icon="swap-horizontal" onPress={() => act.startMove(a)} disabled={act.busy} />
                )}
                <Button label="Randevuyu iptal et" variant="danger" icon="trash-outline" onPress={() => act.setStatus(a, 'CANCELED')} disabled={act.busy} />
              </>
            ) : (
              <Text style={typography.body}>Bu randevu bitti; yapılacak işlem yok.</Text>
            )}
          </>
        ) : null}
      </Sheet>

      <Sheet
        visible={!!act.moving}
        title="Saati değiştir"
        onClose={act.cancelMove}
        footer={
          <>
            <Text style={[typography.caption, { color: act.moving?.status === 'CONFIRMED' && act.moving?.customerPhone ? colors.brand2 : colors.muted }]}>
              {act.moving?.status === 'CONFIRMED' && act.moving?.customerPhone
                ? 'Müşteri onaylayınca saat değişir; o zamana kadar iki saat de tutulur.'
                : 'Saat hemen değişir.'}
            </Text>
            <Button label={act.moving?.status === 'CONFIRMED' && act.moving?.customerPhone ? 'Müşteriye öner' : 'Taşı'} onPress={act.confirmMove} disabled={!act.slot} loading={act.busy} />
          </>
        }
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {act.moveDays.map((d) => (
            <DayChip key={d} date={d} selected={d === act.moveDate} reason={act.moveDayReason(d)} onPress={() => act.setMoveDate(d)} />
          ))}
          {act.canMoreMoveDays ? <MoreDaysChip onPress={act.moreMoveDays} /> : null}
        </ScrollView>
        {act.slots === null ? (
          <Text style={typography.caption}>Boş saatler yükleniyor…</Text>
        ) : act.slots.length === 0 ? (
          <Text style={typography.caption}>Bu gün için uygun boş saat yok.</Text>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {act.slots.map((t) => (
              <Chip key={t} label={hm(t)} selected={act.slot === t} onPress={() => act.setSlot(t)} />
            ))}
          </View>
        )}
      </Sheet>
    </>
  );
}

