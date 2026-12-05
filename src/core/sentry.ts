import * as Sentry from '@sentry/react-native';

/**
 * Hata takibi (Sentry). DSN derleme sırasında EXPO_PUBLIC_SENTRY_DSN ile gelir; boşsa kapalıdır
 * (geliştirmede ve testte hiçbir şey gönderilmez). Kişisel veri gönderilmez.
 */
const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

export function initSentry(): void {
  if (!dsn || __DEV__) return;
  Sentry.init({ dsn, sendDefaultPii: false, tracesSampleRate: 0 });
}

export function reportError(error: unknown, context?: Record<string, unknown>): void {
  if (!dsn || __DEV__) return;
  Sentry.captureException(error, context ? { extra: context } : undefined);
}
