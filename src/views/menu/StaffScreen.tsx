import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

import { Avatar, Button, ErrorView, Field, Loading, Screen, SectionTitle, Sheet } from '../../components/ui';
import { PasswordField } from '../../components/PasswordField';
import { PhoneField } from '../../components/PhoneField';
import { radius, spacing } from '../../core/theme';
import { useInvites } from '../../viewmodels/useInvites';
import { useStaffAdmin } from '../../viewmodels/useStaffAdmin';
import { makeStyles, useTheme } from '../../context/ThemeContext';

function daysLeft(iso: string): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000));
}

export function StaffScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const vm = useStaffAdmin();
  const inv = useInvites();
  if (vm.loading && !vm.data) return <Loading />;
  if (vm.error && !vm.data) return <ErrorView message={vm.error} onRetry={vm.reload} />;

  return (
    <Screen
      refreshing={vm.refreshing}
      onRefresh={async () => {
        await Promise.all([vm.refresh(), inv.reload()]);
      }}
      footer={
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button label="Davet et" icon="paper-plane-outline" onPress={inv.start} style={{ flex: 2 }} />
          <Button label="Elle ekle" variant="ghost" onPress={vm.openCreate} style={{ flex: 1 }} />
        </View>
      }
    >
      <Text style={typography.caption}>
        Yeni personeli “Davet et” ile ekle: ona bir kod gönderirsin, o da uygulamada kendi şifresiyle hesabını açar ve doğrudan işletmene bağlanır. Her çalışan yalnızca kendi takvimini görür.
      </Text>

      {inv.pending.length > 0 ? (
        <>
          <SectionTitle title="Bekleyen davetler" />
          {inv.pending.map((i) => (
            <View key={i.id} style={s.row}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <View style={s.codeBox}>
                  <Text style={s.codeSmall}>{i.displayCode}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.body, { fontWeight: '700' }]}>{i.fullName ?? 'İsimsiz davet'}</Text>
                  <Text style={typography.caption}>Katılmayı bekliyor · {daysLeft(i.expiresAt)} gün geçerli</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                <Button label="Paylaş" icon="share-outline" variant="secondary" small style={{ flex: 1 }} onPress={() => inv.share(i)} />
                <Button label="İptal et" variant="ghost" small style={{ flex: 1 }} onPress={() => inv.cancel(i)} disabled={inv.busy} />
              </View>
            </View>
          ))}
          <SectionTitle title="Ekip" />
        </>
      ) : null}
      {vm.staff.map((st) => (
        <View key={st.id} style={[s.row, !st.active && { opacity: 0.6 }]}>
          <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
            <Avatar name={st.fullName} url={st.avatarUrl} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={[typography.body, { fontWeight: '700' }]}>{st.fullName}</Text>
              <Text style={typography.caption}>
                {[st.role === 'OWNER' ? 'İşletme sahibi' : st.title, st.email].filter(Boolean).join(' · ')}
              </Text>
              {!st.active ? <Text style={[typography.caption, { color: colors.danger }]}>Pasif</Text> : null}
            </View>
          </View>
          {st.role !== 'OWNER' ? (
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
              <Button label="Şifre sıfırla" variant="ghost" small style={{ flex: 1 }} onPress={() => vm.openReset(st.id)} />
              <Button label={st.active ? 'Pasife al' : 'Aktifleştir'} variant={st.active ? 'danger' : 'secondary'} small style={{ flex: 1 }} onPress={() => vm.setActive(st.id, !st.active)} disabled={vm.busy} />
            </View>
          ) : null}
        </View>
      ))}

      <Sheet visible={vm.creating} title="Elle çalışan ekle" onClose={vm.closeCreate} footer={<Button label="Ekle" onPress={vm.create} loading={vm.busy} />}>
        <Field label="Ad soyad" value={vm.form.fullName} onChangeText={(v) => vm.patch({ fullName: v })} autoCapitalize="words" />
        <Field label="Ünvan (isteğe bağlı)" value={vm.form.title} onChangeText={(v) => vm.patch({ title: v })} placeholder="Örn. Kuaför" />
        <Field label="E-posta (giriş için)" value={vm.form.email} onChangeText={(v) => vm.patch({ email: v })} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <PasswordField label="Geçici şifre (çalışan sonra kendi değiştirir)" value={vm.form.password} onChangeText={(v) => vm.patch({ password: v })} />
        <PhoneField label="Telefon (isteğe bağlı)" value={vm.form.phoneNumber} onChangeText={(v) => vm.patch({ phoneNumber: v })} />
      </Sheet>

      <Sheet
        visible={inv.open}
        title={inv.created ? 'Davet hazır' : 'Personel davet et'}
        onClose={inv.close}
        footer={
          inv.created ? (
            <>
              <Button label="Paylaş (WhatsApp, SMS…)" icon="share-social-outline" onPress={() => inv.share(inv.created!)} />
              <Button label="Mesajı kopyala" icon="copy-outline" variant="ghost" onPress={() => inv.copy(inv.created!)} />
            </>
          ) : (
            <Button label="Davet kodu oluştur" icon="ticket-outline" onPress={inv.create} loading={inv.busy} />
          )
        }
      >
        {inv.created ? (
          <View style={{ gap: spacing.md, alignItems: 'center' }}>
            <Text style={[typography.caption, { textAlign: 'center' }]}>
              {inv.created.fullName ? `${inv.created.fullName} bu kodla` : 'Personel bu kodla'} uygulamada “Davet koduyla katıl” diyerek hesabını açar.
            </Text>
            <View style={s.codeBig}>
              <Text style={s.codeBigText}>{inv.created.displayCode}</Text>
            </View>
            <View style={s.note}>
              <Ionicons name="time-outline" size={16} color={colors.muted} />
              <Text style={typography.caption}>7 gün geçerli, tek kullanımlık. Katılınca sana bildirim gelir.</Text>
            </View>
          </View>
        ) : (
          <>
            <Text style={typography.caption}>Kime gönderiyorsun? İsim yazarsan katılırken hazır gelir (isteğe bağlı).</Text>
            <Field label="Personelin adı (isteğe bağlı)" value={inv.name} onChangeText={inv.setName} placeholder="Örn. Can Demir" autoCapitalize="words" />
          </>
        )}
      </Sheet>

      <Sheet visible={vm.resetFor != null} title="Şifre sıfırla" onClose={vm.closeReset} footer={<Button label="Kaydet" onPress={vm.resetPassword} loading={vm.busy} />}>
        <PasswordField label="Yeni şifre" value={vm.newPw} onChangeText={vm.setNewPw} />
      </Sheet>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  codeBox: { backgroundColor: colors.soft, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  codeSmall: { color: colors.green, fontWeight: '800', fontSize: 16, letterSpacing: 2 },
  codeBig: { backgroundColor: colors.soft, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.green, borderStyle: 'dashed', paddingVertical: spacing.xl, paddingHorizontal: spacing.xxl },
  codeBigText: { color: colors.green, fontWeight: '800', fontSize: 38, letterSpacing: 6 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row: { paddingVertical: spacing.sm + 2, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.border },
}));
