/**
 * Tema — renk, boşluk, köşe yarıçapı ve tipografi değerleri.
 * "Canlı ve modern" tema (10 Kasım 2026): mor ana renk, turuncu ikinci renk, Space Grotesk başlıklar.
 * Müşteri PWA'sı (hadibakima-web/src/index.css) ile aynı değerler.
 *
 * AÇIK / KOYU MOD
 * Ekranlar renkleri `useTheme()` ile alır (context/ThemeContext). Stil dosyaları `makeStyles((c) => ({...}))`
 * ile yazılır; `c` o anki modun paletidir. Aşağıdaki statik `colors` ve `typography` yalnız henüz
 * dönüştürülmemiş dosyalar için duruyor ve hep açık modu verir. Yeni kodda kullanmayın.
 *
 * Renk anahtarlarının anlamı (iki modda da aynı):
 *  - green / greenDark: ana renk (adı tarihsel, değeri mor). greenDark yumuşak zeminde metin ve basılı hal.
 *  - surface: kart, giriş alanı, alt çubuk zemini.     - cream: ekran zemini (adı tarihsel).
 *  - onBrand: ana renk (green) ya da danger zemini üstündeki yazı ve ikon.
 *  - white: GERÇEK beyaz; yalnız fotoğraf, karartma ya da geçiş üstündeki yazı için. Zemin için `surface`.
 */

export type Scheme = 'light' | 'dark';

export const lightColors = {
  ink: '#14121F', // ana metin
  green: '#5B3DF5', // birincil marka rengi (mor)
  greenDark: '#4A2EE8', // basılı hal, yumuşak zemin üstünde metin
  brand2: '#F0643A', // ikinci renk (turuncu), küçük vurgular için
  onBrand: '#FFFFFF', // ana renk ve danger zemini üstündeki yazı
  cream: '#F7F6FD', // ekran zemini (adı tarihsel)
  surface: '#FFFFFF', // kart, giriş alanı zemini
  white: '#FFFFFF', // gerçek beyaz (fotoğraf/karartma üstü)
  muted: '#5E5A72', // ikincil metin
  faint: 'rgba(20, 18, 31, 0.6)',
  placeholder: '#8E8AA3', // giriş alanı ipucu yazısı
  border: '#E3DFF5',
  accent: '#FFD9C7', // koyu/mor zemin üstünde açık şeftali
  soft: '#ECE8FF', // yumuşak mor zemin
  danger: '#9F1D35',
  dangerSoft: '#FBE9EC',
  warning: '#8A6114',
  warningSoft: '#F7EEDB',
  neutralSoft: '#EEEDF3',
  overlay: 'rgba(14, 12, 26, 0.5)',
};

export type Palette = typeof lightColors;

export const darkColors: Palette = {
  ink: '#F2F0FA',
  green: '#8B75FF', // koyu zeminde okunur mor (yazı olarak 5.1:1)
  greenDark: '#B9ABFF',
  brand2: '#FF7A52',
  onBrand: '#12101C', // açık mor üstünde koyu yazı (5.4:1)
  cream: '#0E0C18',
  surface: '#1A1729',
  white: '#FFFFFF',
  muted: '#A9A4C2',
  faint: 'rgba(242, 240, 250, 0.6)',
  placeholder: '#7A7594',
  border: '#2E2A48',
  accent: '#FFD9C7',
  soft: '#2A2450',
  danger: '#FF8A9B',
  dangerSoft: '#3A1C26',
  warning: '#E8C170',
  warningSoft: '#3A2F17',
  neutralSoft: '#262338',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

/** Mor → turuncu geçiş (web'deki --hero-gradient ile aynı). Kullanım: components/Gradient. */
export const gradients = {
  light: { colors: ['#4A2EE8', '#8F37EE', '#F0643A'] as const, locations: [0, 0.55, 1] as const },
  dark: { colors: ['#3A22C8', '#7A2ED6', '#D9542C'] as const, locations: [0, 0.55, 1] as const },
};

/** Eski statik palet: hep açık mod. Dönüştürülmemiş dosyalar için. */
export const colors = lightColors;

/** Başlık yazı tipi: App.tsx'te useFonts ile yüklenir (assets/fonts). Yüklenene kadar sistem yazısı görünür. */
export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  displaySemi: 'SpaceGrotesk_600SemiBold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 10, md: 16, lg: 20, xl: 26, pill: 999 } as const;

export function makeTypography(c: Palette) {
  return {
    display: { fontSize: 34, fontFamily: fonts.display, color: c.ink, letterSpacing: -0.8 },
    title: { fontSize: 26, fontFamily: fonts.display, color: c.ink, letterSpacing: -0.5 },
    heading: { fontSize: 19, fontFamily: fonts.display, color: c.ink, letterSpacing: -0.2 },
    subtitle: { fontSize: 16, fontWeight: '700' as const, color: c.ink },
    body: { fontSize: 15, fontWeight: '400' as const, color: c.ink },
    caption: { fontSize: 13, fontWeight: '400' as const, color: c.muted },
    eyebrow: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 1.4, color: c.muted },
  };
}

export type Typography = ReturnType<typeof makeTypography>;

/** Eski statik tipografi: hep açık mod. */
export const typography = makeTypography(lightColors);

export function makeShadow(scheme: Scheme) {
  return scheme === 'dark'
    ? { shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 }
    : { shadowColor: '#4A2EE8', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 };
}

/** Eski statik gölge (açık mod). */
export const shadow = makeShadow('light');
