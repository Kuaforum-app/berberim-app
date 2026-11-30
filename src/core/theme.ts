/**
 * Tema — renk, boşluk, köşe yarıçapı ve tipografi değerleri.
 * Logo teması (16 Kasım 2026): lacivert ana renk, mercan ikinci renk, turkuaz yumuşak zemin
 * (renkler HadiBakıma logosundan alındı), Space Grotesk başlıklar.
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
  ink: '#0E1E33', // ana metin (logodaki lacivertin koyusu)
  green: '#12335C', // birincil marka rengi (lacivert; adı tarihsel)
  greenDark: '#0B2A4D', // basılı hal, yumuşak zemin üstünde metin (logodaki "Bakıma" laciverti)
  brand2: '#E85D4C', // ikinci renk (mercan, logodaki "Hadi"), küçük vurgular için
  onBrand: '#FFFFFF', // ana renk ve danger zemini üstündeki yazı
  cream: '#FFFFFF', // ekran zemini (adı tarihsel); açık temada düz beyaz, bölümler ince çizgiyle ayrılır
  surface: '#FFFFFF', // kart, giriş alanı zemini
  white: '#FFFFFF', // gerçek beyaz (fotoğraf/karartma üstü)
  muted: '#4E5D73', // ikincil metin
  faint: 'rgba(14, 30, 51, 0.6)',
  placeholder: '#8593A6', // giriş alanı ipucu yazısı
  border: '#E6EBF1',
  accent: '#FFD9CF', // koyu/lacivert zemin üstünde açık mercan
  soft: '#E3F5F1', // yumuşak turkuaz zemin
  teal: '#1F9E92', // sıradaki iş vurgusu (şerit)
  tealInk: '#17766D', // soft zemin üstünde turkuaz yazı
  danger: '#9F1D35',
  dangerSoft: '#FBE9EC',
  warning: '#8A6114',
  warningSoft: '#F7EEDB',
  neutralSoft: '#EBF0F5',
  overlay: 'rgba(6, 18, 34, 0.5)',
};

export type Palette = typeof lightColors;

export const darkColors: Palette = {
  ink: '#EEF3F9',
  green: '#6FD6C2', // koyu zeminde ana renk: logodaki turkuaz
  greenDark: '#A8EBDD',
  brand2: '#FF8474',
  onBrand: '#08213D', // turkuaz üstünde lacivert yazı
  cream: '#0A1524',
  surface: '#13223A',
  white: '#FFFFFF',
  muted: '#9EB1C7',
  faint: 'rgba(238, 243, 249, 0.6)',
  placeholder: '#6F839B',
  border: '#24364F',
  accent: '#FFD3C8',
  soft: '#123B45',
  teal: '#6FD6C2',
  tealInk: '#A8EBDD',
  danger: '#FF8A9B',
  dangerSoft: '#3A1C26',
  warning: '#E8C170',
  warningSoft: '#3A2F17',
  neutralSoft: '#1B2B42',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

/** Lacivert → turkuaz geçiş (web'deki --hero-gradient ile aynı). Kullanım: components/Gradient. */
export const gradients = {
  light: { colors: ['#0B2A4D', '#16506E', '#2A8C8C'] as const, locations: [0, 0.55, 1] as const },
  dark: { colors: ['#08213D', '#123F5A', '#1F6F70'] as const, locations: [0, 0.55, 1] as const },
};

/** Eski statik palet: hep açık mod. Dönüştürülmemiş dosyalar için. */
export const colors = lightColors;

/** Başlık yazı tipi: App.tsx'te useFonts ile yüklenir (assets/fonts). Yüklenene kadar sistem yazısı görünür. */
export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  displaySemi: 'SpaceGrotesk_600SemiBold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 14, xl: 18, pill: 999 } as const;

export function makeTypography(c: Palette) {
  return {
    display: { fontSize: 26, fontFamily: fonts.display, color: c.ink, letterSpacing: -0.8 },
    title: { fontSize: 21, fontFamily: fonts.display, color: c.ink, letterSpacing: -0.5 },
    heading: { fontSize: 17, fontFamily: fonts.display, color: c.ink, letterSpacing: -0.2 },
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
    : { shadowColor: '#0B2A4D', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 };
}

/** Eski statik gölge (açık mod). */
export const shadow = makeShadow('light');
