import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useSession } from '../context/SessionContext';
import { makeStyles, useTheme } from '../context/ThemeContext';
import { radius, spacing } from '../core/theme';
import { toast } from '../core/toast';
import type { Session } from '../models/types';
import { Avatar, Button, Sheet } from './ui';

/** Bu telefondaki hesaplar; dokununca şifresiz geçiş. */
export function AccountList({ onSwitched }: { onSwitched?: () => void }) {
  const { colors, typography } = useTheme();
  const s = useStyles();
  const { accounts, session, switchAccount } = useSession();
  const [busy, setBusy] = useState<number | null>(null);

  const pick = async (a: Session) => {
    if (a.staffId === session?.staffId) return;
    setBusy(a.staffId);
    try {
      await switchAccount(a.staffId);
      onSwitched?.();
      toast(`${a.fullName.split(' ')[0]} hesabına geçildi`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ gap: spacing.sm }}>
      {accounts.map((a) => {
        const on = a.staffId === session?.staffId;
        return (
          <Pressable accessibilityRole="button" key={a.staffId} onPress={() => pick(a)} style={({ pressed }) => [s.row, on && s.rowOn, pressed && { opacity: 0.85 }]}>
            <Avatar name={a.fullName} size={42} />
            <View style={{ flex: 1 }}>
              <Text style={typography.subtitle}>{a.fullName}</Text>
              <Text style={typography.caption}>
                {a.businessName} · {a.role === 'OWNER' ? 'İşletme sahibi' : 'Personel'}
              </Text>
            </View>
            {busy === a.staffId ? (
              <ActivityIndicator color={colors.brand2} />
            ) : on ? (
              <Ionicons name="checkmark-circle" size={22} color={colors.brand2} />
            ) : (
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Menüden açılan "Hesap değiştir" penceresi. */
export function AccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { typography } = useTheme();
  const { addAccount } = useSession();
  return (
    <Sheet
      visible={visible}
      title="Hesap değiştir"
      onClose={onClose}
      footer={
        <Button
          label="Başka hesapla giriş yap"
          icon="person-add-outline"
          variant="secondary"
          onPress={async () => {
            onClose();
            await addAccount();
          }}
        />
      }
    >
      <Text style={typography.caption}>Bu telefonda giriş yaptığın hesaplar. Dokunarak şifresiz geçebilirsin.</Text>
      <AccountList onSwitched={onClose} />
    </Sheet>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
  },
  rowOn: { borderColor: colors.brand2, backgroundColor: colors.soft },
}));
