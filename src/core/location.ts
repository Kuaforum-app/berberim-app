/**
 * Telefonun konumu (dükkânın yeri). expo-location yeni bir native modül olduğu için
 * ancak yeni build'de vardır; eski build'de uygulama çökmesin diye modül ihtiyaç anında yüklenir.
 */
export type LocationResult =
  | { ok: true; latitude: number; longitude: number; accuracy: number | null }
  | { ok: false; reason: 'denied' | 'unavailable' | 'error'; message: string };

export async function getCurrentLocation(): Promise<LocationResult> {
  let Location: typeof import('expo-location');
  try {
    Location = await import('expo-location');
  } catch {
    return { ok: false, reason: 'unavailable', message: 'Bu özellik için uygulamanın yeni sürümü gerekiyor.' };
  }
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      return {
        ok: false,
        reason: 'denied',
        message: 'Konum izni verilmedi. Telefonun Ayarlar > Uygulamalar > HadiBakıma > İzinler kısmından konuma izin verebilirsin.',
      };
    }
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return {
      ok: true,
      latitude: Math.round(pos.coords.latitude * 1e6) / 1e6,
      longitude: Math.round(pos.coords.longitude * 1e6) / 1e6,
      accuracy: pos.coords.accuracy ?? null,
    };
  } catch {
    return { ok: false, reason: 'error', message: 'Konum alınamadı. Konum servisinin açık olduğundan emin olup tekrar dene.' };
  }
}

/** Google Haritalar'da konumu açan link (kontrol için). */
export function mapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}
