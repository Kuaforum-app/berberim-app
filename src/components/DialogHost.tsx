import React, { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { setDialogHost, type DialogRequest } from '../core/dialog';
import { radius, spacing } from '../core/theme';
import { makeStyles, useTheme } from '../context/ThemeContext';
import { Button } from './ui';

/** core/dialog.ts'deki confirm/notify pencerelerini uygulamanın tasarımıyla gösterir. App köküne bir kez konur. */
export function DialogHost() {
  const { typography } = useTheme();
  const s = useStyles();
  const [d, setD] = useState<DialogRequest | null>(null);

  useEffect(() => {
    setDialogHost(setD);
    return () => setDialogHost(null);
  }, []);

  const close = (ok: boolean) => {
    d?.resolve(ok);
    setD(null);
  };

  return (
    <Modal visible={!!d} transparent animationType="fade" statusBarTranslucent onRequestClose={() => close(false)}>
      <Pressable style={s.backdrop} onPress={() => close(false)} accessibilityLabel="Kapat">
        <Pressable style={s.box} onPress={() => {}} accessibilityViewIsModal>
          <Text style={typography.title} accessibilityRole="header">
            {d?.title}
          </Text>
          {d?.message ? <Text style={[typography.body, s.message]}>{d.message}</Text> : null}
          <View style={s.actions}>
            {d?.cancelLabel ? <Button label={d.cancelLabel} variant="ghost" onPress={() => close(false)} style={s.btn} /> : null}
            <Button label={d?.confirmLabel ?? 'Tamam'} variant={d?.destructive ? 'danger' : 'primary'} onPress={() => close(true)} style={s.btn} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.xl },
  box: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
  message: { color: colors.muted },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  btn: { flex: 1 },
}));
