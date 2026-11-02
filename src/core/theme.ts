/**
 * Tema — renk, boşluk, köşe yarıçapı ve tipografi değerleri.
 * Müşteri PWA'sı ile aynı görsel dil: yeşil / krem / mürekkep.
 */

export const colors = {
  ink: '#18231F', // ana metin
  green: '#187A55', // birincil marka rengi
  greenDark: '#0F5C40',
  cream: '#F6F5F0', // genel arka plan
  white: '#FFFFFF',
  muted: '#6B736E', // ikincil metin
  faint: 'rgba(24, 35, 31, 0.6)',
  border: '#E5E3DD',
  accent: '#A8D8BA', // koyu zemin üstünde açık yeşil
  soft: '#EAF2EC', // yumuşak yeşil zemin
  danger: '#D64545',
  dangerSoft: '#FBECEC',
  warning: '#AA791C',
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
  shadowColor: '#18231F',
  shadowOpacity: 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;
