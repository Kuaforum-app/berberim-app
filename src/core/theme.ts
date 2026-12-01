/**
 * Tema — renk, boşluk, köşe yarıçapı ve tipografi değerleri.
 * Nude premium tema (1 Aralık 2026): krem zemin, espresso ana renk, gül altın vurgu,
 * Playfair Display (tırnaklı) başlıklar.
 * Müşteri PWA'sı (hadibakima-web/src/index.css) ile aynı değerler.
 *
 * AÇIK / KOYU MOD
 * Ekranlar renkleri `useTheme()` ile alır (context/ThemeContext). Stil dosyaları `makeStyles((c) => ({...}))`
 * ile yazılır; `c` o anki modun paletidir. Aşağıdaki statik `colors` ve `typography` yalnız henüz
 * dönüştürülmemiş dosyalar için duruyor ve hep açık modu verir. Yeni kodda kullanmayın.
 *
 * Renk anahtarlarının anlamı (iki modda da aynı):
 *  - green / greenDark: ana renk (adı tarihsel; açıkta lacivert, koyuda turkuaz). greenDark yumuşak zeminde metin ve basılı hal.
 *  - surface: kart, giriş alanı, alt çubuk zemini.     - cream: ekran zemini (adı tarihsel).
 *  - onBrand: ana renk (green) ya da danger zemini üstündeki yazı ve ikon.
 *  - white: GERÇEK beyaz; yalnız fotoğraf, karartma ya da geçiş üstündeki yazı için. Zemin için `surface`.
 */

export type Scheme = 'light' | 'dark';

export const lightColors = {
  ink: '#2B201C', // ana metin (espresso)
  green: '#3B2A24', // birincil marka rengi (espresso; adı tarihsel)
  greenDark: '#241915', // basılı hal, yumuşak zemin üstünde metin
  brand2: '#9A5A44', // ikinci renk (gül altının okunur tonu), küçük vurgular için
  onBrand: '#FBF3EE', // ana renk ve danger zemini üstündeki yazı
  cream: '#F7EDE6', // ekran zemini (krem/nude)
  surface: '#FFFBF8', // kart, giriş alanı zemini
  white: '#FFFFFF', // gerçek beyaz (fotoğraf/karartma üstü)
  muted: '#6E5D56', // ikincil metin
  faint: 'rgba(43, 32, 28, 0.6)',
  placeholder: '#9C8A82', // giriş alanı ipucu yazısı
  border: '#EAD9CF',
  accent: '#ECBC9F', // koyu zemin üstünde gül altın
  soft: '#F1E1D6', // yumuşak nude zemin
  teal: '#C58B6E', // sıradaki iş vurgusu (şerit): gül altın (adı tarihsel)
  tealInk: '#8A5240', // soft zemin üstünde vurgu yazısı
  danger: '#9F2F2F',
  dangerSoft: '#F8E4E0',
  warning: '#8A5A14',
  warningSoft: '#F6EAD6',
  neutralSoft: '#F2E7E0',
  overlay: 'rgba(43, 32, 28, 0.45)',
};

export type Palette = typeof lightColors;

export const darkColors: Palette = {
  ink: '#F6ECE6',
  green: '#ECBC9F', // koyu zeminde ana renk: gül altın
  greenDark: '#F6D3BD',
  brand2: '#F0B394',
  onBrand: '#2A1E1A', // gül altın üstünde espresso yazı
  cream: '#17110F',
  surface: '#221A17',
  white: '#FFFFFF',
  muted: '#BFA99E',
  faint: 'rgba(246, 236, 230, 0.6)',
  placeholder: '#8C7A72',
  border: '#3A2D28',
  accent: '#ECBC9F',
  soft: '#2E231F',
  teal: '#ECBC9F',
  tealInk: '#F6D3BD',
  danger: '#FF9A8A',
  dangerSoft: '#3A1D19',
  warning: '#E8C170',
  warningSoft: '#3A2F17',
  neutralSoft: '#2A201C',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

/** Espresso → gül altın geçiş (web'deki --hero-gradient ile aynı). Kullanım: components/Gradient. */
export const gradients = {
  light: { colors: ['#241915', '#4A3029', '#9C6B57'] as const, locations: [0, 0.55, 1] as const },
  dark: { colors: ['#120D0B', '#2E1F1A', '#6E4A3C'] as const, locations: [0, 0.55, 1] as const },
};

/** Eski statik palet: hep açık mod. Dönüştürülmemiş dosyalar için. */
export const colors = lightColors;

/** Başlık yazı tipi: App.tsx'te useFonts ile yüklenir (assets/fonts). Yüklenene kadar sistem yazısı görünür. */
export const fonts = {
  display: 'PlayfairDisplay_700Bold',
  displaySemi: 'PlayfairDisplay_600SemiBold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 14, xl: 18, pill: 999 } as const;

export function makeTypography(c: Palette) {
  return {
    display: { fontSize: 26, fontFamily: fonts.display, color: c.ink, letterSpacing: -0.3 },
    title: { fontSize: 21, fontFamily: fonts.display, color: c.ink, letterSpacing: -0.2 },
    heading: { fontSize: 17, fontFamily: fonts.display, color: c.ink, letterSpacing: 0 },
    subtitle: { fontSize: 15, fontWeight: '700' as const, color: c.ink },
    body: { fontSize: 14, fontWeight: '400' as const, color: c.ink },
    caption: { fontSize: 12, fontWeight: '400' as const, color: c.muted },
    eyebrow: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 1, color: c.muted },
  };
}

export type Typography = ReturnType<typeof makeTypography>;

/** Eski statik tipografi: hep açık mod. */
export const typography = makeTypography(lightColors);

export function makeShadow(scheme: Scheme) {
  return scheme === 'dark'
    ? { shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 }
    : { shadowColor: '#78503C', shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 };
}

/** Eski statik gölge (açık mod). */
export const shadow = makeShadow('light');
