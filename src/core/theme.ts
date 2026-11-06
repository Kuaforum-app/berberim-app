/**
 * Tema — renk, boşluk, köşe yarıçapı ve tipografi değerleri.
 * Müşteri PWA'sı ile aynı görsel dil (GözAl): mercan / krem / antrasit.
 * Not: `green` adı eski; değeri artık marka mercanı (#CC4129, beyazla 4.8:1 kontrast).
 */

export const colors = {
  ink: '#2B2B2B', // ana metin
  green: '#CC4129', // birincil marka rengi (mercan, metin/buton için koyulaştırılmış)
  greenDark: '#A8301B',
  cream: '#FFF8F2', // genel arka plan
  white: '#FFFFFF',
  muted: '#6B625C', // ikincil metin
  faint: 'rgba(43, 43, 43, 0.6)',
  border: '#EDE5DF',
  accent: '#FFD3A8', // koyu zemin üstünde açık şeftali
  soft: '#FCE9E3', // yumuşak mercan zemin
  danger: '#9F1D35',
  dangerSoft: '#F8E6EA',
  warning: '#8A6114',
  warningSoft: '#F5ECD8',
  neutralSoft: '#ECEAE6',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 24, pill: 999 } as const;

export const typography = {
  display: { fontSize: 32, fontWeight: '800' as const, color: colors.ink, letterSpacing: -0.5 },
  title: { fontSize: 24, fontWeight: '800' as const, color: colors.ink },
  heading: { fontSize: 19, fontWeight: '800' as const, color: colors.ink },
  subtitle: { fontSize: 16, fontWeight: '700' as const, color: colors.ink },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.ink },
  caption: { fontSize: 13, fontWeight: '400' as const, color: colors.muted },
  eyebrow: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 1.4, color: colors.muted },
} as const;

export const shadow = {
  shadowColor: '#2B2B2B',
  shadowOpacity: 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;
