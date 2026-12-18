/**
 * Tema — renk, boşluk, köşe yarıçapı ve tipografi değerleri.
 * Nude premium tema (1 Aralık 2026): krem zemin, espresso ana renk, gül altın vurgu,
 * Bodoni Moda (tırnaklı) başlıklar (18 Ara 2026'dan beri, web ile aynı; logo yazısı Playfair Display).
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
  teal: '#9A5A44', // sıradaki iş vurgusu (şerit) = tek vurgu (brand2 ile aynı; adı tarihsel)
  tealInk: '#8A5240', // soft zemin üstünde vurgu yazısı
  pending: '#B4532A', // durum: onay bekliyor (yalnız hap/şerit)
  pendingSoft: '#FBE6DA',
  done: '#5B6B3A', // durum: onaylandı / tamamlandı (yalnız hap/şerit)
  doneSoft: '#E4E9D3',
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
  pending: '#F2A27A',
  pendingSoft: '#3A251B',
  done: '#B9C98F',
  doneSoft: '#262B1A',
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

/** Yazı tipleri: App.tsx'te useFonts ile yüklenir (assets/fonts). Yüklenene kadar sistem yazısı görünür. */
export const fonts = {
  display: 'BodoniModa_700Bold',
  displaySemi: 'BodoniModa_600SemiBold',
  /** Yalnız "HadiBakıma" logo yazısı (web'deki logo ile aynı). */
  brand: 'PlayfairDisplay_700Bold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 14, xl: 18, pill: 999 } as const;

/**
 * Yazı ölçeği (5 Aralık 2026, tasarım sistemi): YALNIZ 5 boyut 28 / 17 / 15 / 13 / 11 ve 2 kalınlık 400 / 600
 * (yalnız sayı ve saat 700: `value`). Ekranlarda elle fontSize / fontWeight yazma; buradan al.
 *  display  28 Bodoni Moda  ekran başlığı ("Bugün")
 *  title / heading  17 / 600  bölüm başlığı, kart başlığı
 *  subtitle 15 / 600  liste satırında ad
 *  label    13 / 600  form alanı etiketi (input'un hemen üstü; cümle düzeni: "Telefon", "Şifre")
 *  body     15 / 400  gövde
 *  caption  13 / 400  ikincil (muted)
 *  eyebrow  11 / 600  BÜYÜK HARF etiket (muted)
 *  value    sayı/saat 700 (boyutu yanına verilir: { ...t.value, fontSize: 28 } yerine valueLg / valueSm)
 */
export function makeTypography(c: Palette) {
  return {
    display: { fontSize: 28, fontFamily: fonts.displaySemi, color: c.ink, letterSpacing: -0.3 },
    title: { fontSize: 17, fontWeight: '600' as const, color: c.ink },
    heading: { fontSize: 17, fontWeight: '600' as const, color: c.ink },
    subtitle: { fontSize: 15, fontWeight: '600' as const, color: c.ink },
    /** Form alanı etiketi: input'un hemen üstündeki yazı. Her yerde bu stil kullanılır (büyük harf değil). */
    label: { fontSize: 13, fontWeight: '600' as const, color: c.ink },
    body: { fontSize: 15, fontWeight: '400' as const, color: c.ink },
    caption: { fontSize: 13, fontWeight: '400' as const, color: c.muted },
    eyebrow: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 1, color: c.muted, textTransform: 'uppercase' as const },
    valueLg: { fontSize: 28, fontWeight: '700' as const, color: c.ink, fontVariant: ['tabular-nums' as const] },
    valueSm: { fontSize: 13, fontWeight: '700' as const, color: c.ink, fontVariant: ['tabular-nums' as const] },
    link: { fontSize: 15, fontWeight: '600' as const, color: c.brand2 },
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
