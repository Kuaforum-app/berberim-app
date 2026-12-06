/**
 * Sesle randevu: konuşulan Türkçe cümleyi randevu alanlarına çevirir.
 *
 * <b>Neden saf dosya:</b> React/Expo importu yok; `tests/voiceParse.test.ts` bunu doğrudan
 * node ile çalıştırıp kuralları sınar. Mikrofon, izin, ağ burada yok — yalnız metin → alanlar.
 *
 * Örnek: "yarın saat üçte ahmet yılmaz saç sakal"
 *   → { date: yarın, time: '15:00', serviceIds: [saç, sakal], customerName: 'Ahmet Yılmaz' }
 */

export interface VoiceParseContext {
  /** YYYY-MM-DD. "bugün", "yarın" ve hafta günleri buna göre hesaplanır. */
  today: string;
  services: { id: number; name: string }[];
  staff: { id: number; fullName: string }[];
}

export interface VoiceAppointment {
  /** YYYY-MM-DD */
  date?: string;
  /** HH:mm */
  time?: string;
  serviceIds: number[];
  staffId?: number;
  customerName?: string;
  phone?: string;
}

/* ---------- Metin normalizasyonu ---------- */

/**
 * Karşılaştırma biçimi: Türkçe küçük harf + şapkalı/aksansız katlama.
 * "ÜÇ" → "uc", "SAÇ" → "sac", "Tıraşı" → "tirasi". Görünen metin (müşteri adı) ayrı tutulur.
 */
export function fold(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/[’'`´]/g, '');
}

const DELIMS = /[^a-z0-9:]+/;

/* ---------- Sayı sözcükleri ---------- */

const WORD_NUM: Record<string, number> = {
  sifir: 0,
  bir: 1,
  iki: 2,
  uc: 3,
  dort: 4,
  bes: 5,
  alti: 6,
  yedi: 7,
  sekiz: 8,
  dokuz: 9,
  on: 10,
  yirmi: 20,
  otuz: 30,
};
const WORD_KEYS = Object.keys(WORD_NUM).sort((a, b) => b.length - a.length);
/** Sayıdan sonra gelebilecek hâl ekleri: "üçte", "dörtte", "onda", "yediye". */
const NUM_SUFFIX = /^(|te|ta|de|da|e|a|ye|ya|ten|tan|den|dan)$/;

/** Tek sözcükten sayı: "üç", "üçte", "on", "yirmi" → sayı; değilse null. */
function numberFromWord(token: string): number | null {
  for (const key of WORD_KEYS) {
    if (token.startsWith(key) && NUM_SUFFIX.test(token.slice(key.length))) return WORD_NUM[key];
  }
  return null;
}

/** "3", "3te", "15" → sayı (yalnız 0-99). */
function numberFromDigits(token: string): number | null {
  if (!/^\d{1,2}[a-z]{0,3}$/.test(token)) return null;
  const n = Number.parseInt(token, 10);
  return Number.isNaN(n) ? null : n;
}

/* ---------- Tarih ---------- */

const WEEKDAYS: { key: string; day: number }[] = [
  { key: 'pazartesi', day: 1 },
  { key: 'cumartesi', day: 6 },
  { key: 'carsamba', day: 3 },
  { key: 'persembe', day: 4 },
  { key: 'sali', day: 2 },
  { key: 'cuma', day: 5 },
  { key: 'pazar', day: 0 },
];
const MONTHS = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];

const pad2 = (n: number) => String(n).padStart(2, '0');

function toIso(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

function parseIso(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDays(iso: string, n: number): string {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** "aralikta" gibi ekli hâlleri de yakalar (ek en çok 3 harf). */
function startsWithSuffix(token: string, word: string, maxSuffix = 3): boolean {
  return token.startsWith(word) && token.length - word.length <= maxSuffix;
}

/* ---------- Zaman biçimleri ---------- */

const MERIDIEM = [
  { key: 'ogleden sonra', evening: true },
  { key: 'ogleden', evening: true },
  { key: 'oglen', evening: true },
  { key: 'ogle', evening: true },
  { key: 'aksam', evening: true },
  { key: 'sabah', evening: false },
];

/** "10:30", "15.30" → { h, m } */
function clockFromToken(token: string): { h: number; m: number } | null {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(token);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return { h, m: min };
}

/* ---------- Hizmet ve personel ---------- */

/** Hizmet adındaki anlamlı kelimeler: "Saç + Sakal" → ["sac", "sakal"] */
function nameTokens(name: string): string[] {
  return fold(name)
    .split(DELIMS)
    .filter((w) => w.length >= 2 && w !== 've');
}

/** Konuşulan kelime hizmet kelimesini tutuyor mu (ek toleranslı, en az 3 harf ortak kök). */
function wordMatches(spoken: string, word: string): boolean {
  if (spoken === word) return true;
  if (spoken.length >= 3 && word.length >= 3) return spoken.startsWith(word) || word.startsWith(spoken);
  return false;
}

const FILLER = new Set([
  'randevu',
  'randevuya',
  'randevuya',
  'icin',
  'ekle',
  'ekler',
  'ekleyin',
  'ile',
  'olarak',
  'al',
  'alir',
  'ver',
  'bir',
  'tane',
  'lutfen',
  'lütfen',
  've',
  'de',
  'da',
  'te',
  'ta',
  'saat',
  'gunu',
  'gun',
  'tarihine',
  'yaz',
  'kaydet',
  'not',
  'daha',
]);

/**
 * Personel ilk adının alabileceği hâl/birliktelik ekleri (katlanmış metinde):
 * "mehmet'e" → "mehmete" (e), "ahmetle" → "ahmetle" (le), "mehmet'e" (ye).
 */
const STAFF_NAME_SUFFIX = new Set(['e', 'a', 'le', 'la', 'ye', 'ya', 'ne', 'na']);

/**
 * Personel adını işaretleyen yardımcı kelimeler: "ahmet usta", "mehmet ile".
 * Bunlar eşleşince müşteri adından da çıkarılır.
 */
const STAFF_HELPER_WORD = ['usta', 'abi', 'bey', 'hanim', 'ile', 'yanina', 'tarafindan'];

/**
 * Konuşulan cümleyi randevu alanlarına çevirir. Eşleşmeyen alan `undefined` döner;
 * çağıran taraf yalnız dolu alanları forma yazar (kullanıcının elle girdiği korunur).
 */
export function parseVoiceAppointment(text: string, ctx: VoiceParseContext): VoiceAppointment {
  // İki paralel dizi: `key` eşleştirme (katlanmış), `display` müşteri adı için (Türkçe harfleri korur).
  const pairs = text
    .split(/\s+/)
    .map((p) => ({
      key: fold(p).replace(/^[.,!;]+|[.,!;]+$/g, ''),
      display: p.replace(/[’'`´]/g, '').replace(/^[.,!;]+|[.,!;]+$/g, ''),
    }))
    .filter((x) => x.key.length > 0);
  const tokens = pairs.map((x) => x.key);
  const display = pairs.map((x) => x.display);
  const consumed = new Set<number>();
  const result: VoiceAppointment = { serviceIds: [] };

  /* --- 1) Telefon: 10-11 haneli, boşlukla söylenmiş olabilir ("0532 123 45 67") --- */
  for (let i = 0; i < tokens.length; i++) {
    if (!/^\d+$/.test(tokens[i])) continue;
    let joined = '';
    let end = i;
    for (let j = i; j < tokens.length; j++) {
      if (!/^\d+$/.test(tokens[j])) break;
      if ((joined + tokens[j]).length > 11) break;
      joined += tokens[j];
      end = j;
      if (joined.length >= 10 && (joined[0] === '0' || (joined.length === 10 && joined[0] === '5'))) {
        result.phone = joined;
        for (let k = i; k <= end; k++) consumed.add(k);
        break;
      }
    }
    if (result.phone) break;
  }

  /* --- 2) Tarih --- */
  for (let i = 0; i < tokens.length && !result.date; i++) {
    if (consumed.has(i)) continue;
    const t = tokens[i];
    const next = tokens[i + 1];

    if (next && (startsWithSuffix(t, 'obur', 1) || startsWithSuffix(t, 'ertesi', 1)) && startsWithSuffix(next, 'gun', 2)) {
      result.date = addDays(ctx.today, 2);
      consumed.add(i).add(i + 1);
      break;
    }
    if (startsWithSuffix(t, 'bugun', 2)) {
      result.date = ctx.today;
      consumed.add(i);
      break;
    }
    if (startsWithSuffix(t, 'yarin', 2)) {
      result.date = addDays(ctx.today, 1);
      consumed.add(i);
      break;
    }
    const wd = WEEKDAYS.find((w) => startsWithSuffix(t, w.key));
    if (wd) {
      const today = parseIso(ctx.today);
      const diff = (wd.day - today.getDay() + 7) % 7;
      result.date = addDays(ctx.today, diff);
      consumed.add(i);
      break;
    }
    // "15 aralık" / "15 aralıkta"
    const dayNum = numberFromDigits(t);
    const monthIdx = next ? MONTHS.findIndex((mo) => startsWithSuffix(next, mo)) : -1;
    if (dayNum != null && dayNum >= 1 && dayNum <= 31 && monthIdx >= 0) {
      const today = parseIso(ctx.today);
      const year = new Date(today.getFullYear(), monthIdx, dayNum) < today ? today.getFullYear() + 1 : today.getFullYear();
      result.date = toIso(year, monthIdx + 1, dayNum);
      consumed.add(i).add(i + 1);
      break;
    }
  }

  /* --- 3) Saat --- */
  let hour: number | null = null;
  let minute = 0;
  let explicitMeridiem: boolean | null = null; // true: öğleden sonra, false: sabah

  const numberAt = (i: number): { value: number; len: number } | null => {
    const t = tokens[i];
    if (consumed.has(i)) return null;
    const digits = numberFromDigits(t);
    if (digits != null) return { value: digits, len: 1 };
    const word = numberFromWord(t);
    if (word != null) {
      // "on bir", "yirmi dört": onluk + birlik
      const base = word;
      const nxt = tokens[i + 1] && !consumed.has(i + 1) ? numberFromWord(tokens[i + 1]) : null;
      if ((base === 10 || base === 20) && nxt != null && nxt >= 1 && nxt <= 9) return { value: base + nxt, len: 2 };
      return { value: word, len: 1 };
    }
    return null;
  };

  for (let i = 0; i < tokens.length && hour === null; i++) {
    if (consumed.has(i)) continue;
    const clock = clockFromToken(tokens[i]);
    if (clock) {
      hour = clock.h;
      minute = clock.m;
      consumed.add(i);
      break;
    }
    const n = numberAt(i);
    if (!n || n.value > 24) continue;
    hour = n.value;
    for (let k = i; k < i + n.len; k++) consumed.add(k);
    let j = i + n.len;
    // "buçuk" / "yarım" / "çeyrek geçe" / "çeyrek kala"
    if (tokens[j] === 'bucuk' || tokens[j] === 'yarim') {
      minute = 30;
      consumed.add(j);
    } else if (tokens[j] === 'ceyrek') {
      consumed.add(j);
      if (tokens[j + 1] === 'gece' || tokens[j + 1] === 'geciyor') {
        minute = 15;
        consumed.add(j + 1);
      } else if (tokens[j + 1] === 'kala' || tokens[j + 1] === 'var') {
        hour = (hour + 23) % 24;
        minute = 45;
        consumed.add(j + 1);
      } else {
        minute = 15;
      }
    }
    break;
  }

  // "sabah" / "öğleden sonra" / "akşam" / "öğlen"
  for (let i = 0; i < tokens.length && explicitMeridiem === null; i++) {
    if (consumed.has(i)) continue;
    const two = tokens[i + 1] ? `${tokens[i]} ${tokens[i + 1]}` : '';
    const hit = MERIDIEM.find((mi) => mi.key === two) ?? MERIDIEM.find((mi) => mi.key === tokens[i]);
    if (!hit) continue;
    explicitMeridiem = hit.evening;
    consumed.add(i);
    if (hit.key.includes(' ')) consumed.add(i + 1);
  }

  if (hour !== null) {
    if (hour === 24) hour = 0;
    if (explicitMeridiem === true) {
      if (hour < 12) hour += 12;
    } else if (explicitMeridiem === null && hour >= 1 && hour <= 7) {
      // Berber 08:00-20:00 çalışır: "saat üç" sabah değil, öğleden sonra üç.
      hour += 12;
    }
    result.time = `${pad2(hour)}:${pad2(minute)}`;
  }

  /* --- 4) Hizmet: kelime bazlı bulanık eşleme, ek toleranslı --- */
  const spoken = tokens.map((t, i) => ({ t, i })).filter((x) => !consumed.has(x.i) && x.t.length >= 2);
  type Cand = { id: number; order: number; words: string[]; matched: Set<string>; };
  const cands: Cand[] = [];
  for (let order = 0; order < ctx.services.length; order++) {
    const svc = ctx.services[order];
    const words = nameTokens(svc.name);
    if (words.length === 0) continue;
    const matched = new Set<string>();
    for (const w of spoken) if (words.some((word) => wordMatches(w.t, word))) matched.add(w.t);
    if (matched.size > 0) cands.push({ id: svc.id, order, words, matched });
  }
  const ranked = cands
    .map((c) => ({ ...c, coverage: c.matched.size / c.words.length, count: c.matched.size }))
    .sort((a, b) => b.coverage - a.coverage || b.count - a.count || a.words.length - b.words.length || a.order - b.order);

  const picked: typeof ranked = [];
  for (const c of ranked) {
    // Kapsama oranı düşük adaylar ("saç" derken "Saç Yıkama") daha iyi aday varsa elenir.
    if (picked.length > 0 && c.coverage < picked[0].coverage) break;
    // "Saç + Sakal" gibi paket hizmet, parçalarını kapsıyorsa yalnız kendisi seçilir.
    if (picked.some((p) => [...c.matched].every((m) => p.matched.has(m)))) continue;
    for (let k = picked.length - 1; k >= 0; k--) {
      if ([...picked[k].matched].every((m) => c.matched.has(m))) picked.splice(k, 1);
    }
    picked.push(c);
  }
  result.serviceIds = picked.map((p) => p.id).sort((a, b) => a - b);
  const serviceWords = new Set(picked.flatMap((p) => p.words));

  /* --- 5) Personel ---
   * Yalın ilk ad tek başına personel DEĞİLDİR: "ahmet yılmaz" müşteri adıdır.
   * Eşleşme yalnız üç yoldan olur:
   *   (a) hâl/birliktelik eki: "mehmet'e", "mehmete", "ahmetle"
   *   (b) ardından yardımcı kelime: "ahmet usta", "mehmet ile", "ahmet bey"
   *   (c) personelin tam adı: "mehmet kaya"
   */
  for (let i = 0; i < tokens.length && result.staffId === undefined; i++) {
    if (consumed.has(i)) continue;
    const t = tokens[i];
    for (const st of ctx.staff) {
      const parts = fold(st.fullName).split(/\s+/).filter(Boolean);
      const first = parts[0];
      if (!first || first.length < 3) continue;
      const surname = parts.slice(1);
      const suffix = t.startsWith(first) ? t.slice(first.length) : null;

      // (c) Tam ad: "mehmet kaya" / "mehmet kaya'ya"
      const fullNameSpoken =
        (suffix === '' || (suffix !== null && STAFF_NAME_SUFFIX.has(suffix))) &&
        surname.length > 0 &&
        surname.every((w, k) => tokens[i + 1 + k] != null && !consumed.has(i + 1 + k) && wordMatches(tokens[i + 1 + k], w));

      // (a) Ekli ad: "mehmete", "ahmetle", "mehmet'e"
      const suffixed = suffix !== null && suffix !== '' && STAFF_NAME_SUFFIX.has(suffix);

      // (b) Yalın ad + yardımcı kelime: "ahmet usta", "mehmet usta ile"
      const helperIdx = suffix === '' ? i + 1 : -1;
      const helper =
        helperIdx >= 0 && tokens[helperIdx] != null && !consumed.has(helperIdx)
          ? STAFF_HELPER_WORD.find((h) => startsWithSuffix(tokens[helperIdx], h, 3))
          : undefined;

      if (!fullNameSpoken && !suffixed && !helper) continue;

      result.staffId = st.id;
      consumed.add(i);
      if (fullNameSpoken) {
        surname.forEach((_, k) => consumed.add(i + 1 + k));
      } else if (helper) {
        consumed.add(helperIdx);
        // "mehmet kaya usta" gibi: addan sonra soyadı söylendiyse ada karışmasın.
        surname.forEach((w, k) => {
          const j = helperIdx + 1 + k;
          if (tokens[j] != null && wordMatches(tokens[j], w)) consumed.add(j);
        });
      } else if (suffixed) {
        surname.forEach((w, k) => {
          const j = i + 1 + k;
          if (tokens[j] != null && wordMatches(tokens[j], w)) consumed.add(j);
        });
      }
      break;
    }
  }

  /* --- 6) Müşteri adı: kalan anlamlı kelimeler, Türkçe başlık harfi --- */
  const nameWords: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (consumed.has(i)) continue;
    const t = tokens[i];
    if (t.length < 2) continue;
    if (/^\d+$/.test(t)) continue;
    if (FILLER.has(t)) continue;
    if (numberFromWord(t) != null) continue;
    if (serviceWords.has(t)) continue;
    if (WEEKDAYS.some((w) => startsWithSuffix(t, w.key)) || MONTHS.some((mo) => startsWithSuffix(t, mo))) continue;
    nameWords.push(display[i] || t);
  }
  if (nameWords.length > 0) {
    result.customerName = nameWords
      .map((w) => {
        const lower = w.toLocaleLowerCase('tr-TR');
        return lower.charAt(0).toLocaleUpperCase('tr-TR') + lower.slice(1);
      })
      .join(' ');
  }

  return result;
}
