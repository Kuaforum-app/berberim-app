import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, typography } from '../core/theme';
import { reportError } from '../core/sentry';

type Props = { children: React.ReactNode };
type State = { error: Error | null };

/**
 * Ekran çizilirken beklenmeyen bir hata olursa React tüm ağacı kaldırır ve kullanıcı beyaz ekranla kalır.
 * Bu sınır hatayı yakalar, tam ekran bir "Tekrar dene" görünümü gösterir ve hatayı sıfırlayıp ağacı yeniden çizer.
 * Sınıf bileşeni ve statik tema: ThemeProvider'ın kendisi de çökmüş olabilir, hook kullanmıyoruz.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    reportError(error, { componentStack: info.componentStack });
    if (__DEV__) {
      console.error('[cokme]', error, info.componentStack);
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error === null) {
      return this.props.children;
    }

    return (
      <View style={styles.root}>
        <Text style={styles.title}>Bir şeyler ters gitti</Text>
        <Text style={styles.body}>
          Uygulamada beklenmeyen bir hata oldu. Kayıtların güvende; tekrar deneyebilirsin. Sorun sürerse uygulamayı kapatıp yeniden aç.
        </Text>
        <Pressable
          onPress={this.reset}
          accessibilityRole="button"
          accessibilityLabel="Tekrar dene"
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>Tekrar dene</Text>
        </Pressable>
        {__DEV__ ? <Text style={styles.devMessage}>{this.state.error.message}</Text> : null}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.cream,
  },
  title: {
    ...typography.title,
    marginBottom: 12,
  },
  body: {
    ...typography.body,
    marginBottom: 24,
  },
  button: {
    minHeight: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.brand2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    alignSelf: 'flex-start',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  devMessage: {
    marginTop: 20,
    fontSize: 12,
    color: colors.muted,
  },
});
