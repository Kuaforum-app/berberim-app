import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { TitlePicker } from '../../components/TitlePicker';
import { Avatar, Button, ErrorView, Field, Loading, Pill, Screen, SectionTitle, Sheet } from '../../components/ui';
import { PasswordField } from '../../components/PasswordField';
import { PhoneField } from '../../components/PhoneField';
import { radius, spacing } from '../../core/theme';
import { useInvites } from '../../viewmodels/useInvites';
import { useStaffAdmin } from '../../viewmodels/useStaffAdmin';
import { staffLimitReached } from '../../core/plan';
import { SHOW_PLANS } from '../../core/config';
import { usePlan } from '../../viewmodels/usePlan';
import { useNavigation } from '@react-navigation/native';
import { makeStyles, useTheme } from '../../context/ThemeContext';

function daysLeft(iso: string): number {
  // Pay: telefonun saati sunucudan birkaç saniye geriyse yeni davet "8 gün" görünmesin.
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000 - 0.01));
}

export function StaffScreen() {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const vm = useStaffAdmin();
  const inv = useInvites();
  const plan = usePlan();
  const nav = useNavigation<any>();
  const full = staffLimitReached(plan, vm.staff.filter((st) => st.active).length);
  const [actionMenuFor, setActionMenuFor] = useState<number | null>(null);
  const staffForMenu = vm.staff.find((st) => st.id === actionMenuFor);

  if (vm.loading && !vm.data) return <Loading />;
  if (vm.error && !vm.data) return <ErrorView message={vm.error} onRetry={vm.reload} />;

  return (
    <Screen
      refreshing={vm.refreshing}
      onRefresh={async () => {
        await Promise.all([vm.refresh(), inv.reload()]);
      }}
      footer={
        full ? (
          <View style={s.lock}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.brand2} />
            <Text style={[typography.caption, { flex: 1 }]}>
              {SHOW_PLANS ? `Başlangıç paketinde en çok ${plan.maxStaff} personel olur.` : `En çok ${plan.maxStaff} personel eklenebilir.`}
            </Text>
            {SHOW_PLANS ? <Button label="Paketleri gör" small onPress={() => nav.navigate('Plan')} /> : null}
          </View>
        ) : (
          <View style={s.footer}>
            <Button label="Davet et" icon="paper-plane-outline" onPress={inv.start} style={{ flex: 3 }} />
            <Button label="Elle ekle" variant="ghost" onPress={vm.openCreate} style={{ flex: 2 }} />
          </View>
        )
      }
    >
      <Text style={typography.caption}>
        Yeni personeli "Davet et" ile ekle: bir kod gönderirsin, o da uygulamada şifresiyle hesabını açar ve işletmene bağlanır.
      </Text>

      {inv.pending.length > 0 ? (
        <>
          <SectionTitle title="Bekleyen davetler" />
          {inv.pending.map((i) => (
            <View key={i.id} style={s.inviteCard}>
              <View style={s.inviteTop}>
                <View style={s.codeBox}>
                  <Text style={s.codeText}>{i.displayCode}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.inviteName}>{i.fullName ?? 'İsimsiz davet'}</Text>
                  <Text style={s.inviteMeta}>Katılmayı bekliyor · {daysLeft(i.expiresAt)} gün geçerli</Text>
                </View>
              </View>
              <View style={s.inviteActions}>
                <Button label="Paylaş" icon="share-outline" variant="secondary" small style={{ flex: 1 }} onPress={() => inv.share(i)} />
                <Button label="İptal et" variant="ghost" small style={{ flex: 1 }} onPress={() => inv.cancel(i)} disabled={inv.busy} />
              </View>
            </View>
          ))}
          <SectionTitle title="Ekip" />
        </>
      ) : null}

      {vm.staff.map((st) => (
        <View key={st.id} style={[s.card, !st.active && { opacity: 0.6 }]}>
          <View style={s.cardRow}>
            <View style={s.cardLeft}>
              <Avatar name={st.fullName} url={st.avatarUrl} size={42} />
              <View style={s.cardText}>
                <View style={s.nameRow}>
                  <Text style={s.name}>{st.fullName}</Text>
                  <View style={s.badge}>
                    {st.role === 'OWNER' ? (
                      <Pill label="Sahip" tone="accent" />
                    ) : (
                      <Pill label={st.active ? 'Aktif' : 'Pasif'} tone={st.active ? 'done' : 'danger'} />
                    )}
                  </View>
                </View>
                <Text style={s.subtitle}>
                  {st.role === 'OWNER' ? st.email : [st.title, st.email].filter(Boolean).join(' · ')}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => setActionMenuFor(st.id)}
              accessibilityLabel="İşlemler"
              accessibilityRole="button"
              hitSlop={12}
            >
              <Text style={s.menuButton}>⋯</Text>
            </Pressable>
          </View>
        </View>
      ))}

      <Sheet visible={vm.creating} title="Elle personel ekle" onClose={vm.closeCreate} footer={<Button label="Ekle" onPress={vm.create} loading={vm.busy} />}>
        <Field label="Ad soyad" value={vm.form.fullName} onChangeText={(v) => vm.patch({ fullName: v })} autoCapitalize="words" />
        <TitlePicker label="Ünvan (isteğe bağlı)" value={vm.form.title} onChange={(v) => vm.patch({ title: v })} isOwner={false} />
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
              {inv.created.fullName ? `${inv.created.fullName} bu kodla` : 'Personel bu kodla'} uygulamada "Davet koduyla katıl" diyerek hesabını açar.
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

      <Sheet
        visible={actionMenuFor != null}
        title="İşlemler"
        onClose={() => setActionMenuFor(null)}
        footer={
          staffForMenu && staffForMenu.role !== 'OWNER' ? (
            <>
              <Button
                label="Şifre sıfırla"
                variant="ghost"
                onPress={() => {
                  vm.openReset(staffForMenu.id);
                  setActionMenuFor(null);
                }}
                style={{ flex: 1 }}
              />
              <Button
                label={staffForMenu.active ? 'Pasife al' : 'Aktifleştir'}
                variant={staffForMenu.active ? 'danger' : 'secondary'}
                onPress={() => {
                  vm.setActive(staffForMenu.id, !staffForMenu.active);
                  setActionMenuFor(null);
                }}
                style={{ flex: 1 }}
                disabled={vm.busy}
              />
            </>
          ) : null
        }
      >
        <View />
      </Sheet>
    </Screen>
  );
}

const useStyles = makeStyles((colors, { typography }) => ({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  cardText: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    ...typography.subtitle,
  },
  badge: {},
  subtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  menuButton: {
    fontSize: 20,
    color: colors.muted,
    padding: spacing.xs,
  },
  inviteCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  inviteTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  codeBox: {
    backgroundColor: colors.soft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  codeText: {
    color: colors.brand2,
    fontWeight: '600',
    fontSize: 16,
    letterSpacing: 2,
  },
  inviteName: {
    ...typography.subtitle,
  },
  inviteMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  inviteActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  lock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
  },
  codeBig: {
    backgroundColor: colors.soft,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.brand2,
    borderStyle: 'dashed',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.xxl,
  },
  codeBigText: {
    color: colors.brand2,
    fontWeight: '600',
    fontSize: 38,
    letterSpacing: 6,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
}));
