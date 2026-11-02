/**
 * Güvenli şifre kuralları — sunucudaki PasswordPolicy ile aynı (sunucu da ayrıca denetler).
 * 8+ karakter, en az bir harf ve bir rakam, yaygın şifre değil, aynı karakter art arda 4 kez yok, 5'li sıralı dizi yok.
 */
const COMMON = new Set([
  '12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', '12341234', '11223344',
  'password', 'password1', 'password123', 'passw0rd', 'qwerty12', 'qwerty123', 'qwertyui', 'asdfghjk',
  '1q2w3e4r', '1q2w3e4r5t', 'q1w2e3r4', 'abc12345', 'abcd1234', 'a1b2c3d4', 'iloveyou1',
  'sifre123', 'şifre123', 'sifre1234', 'parola123', 'parola12', 'berber123', 'berber12', 'admin123',
  'galatasaray1', 'fenerbahce1', 'besiktas1', 'trabzonspor1',
]);

const isLetter = (c: string) => c.toLocaleLowerCase('tr') !== c.toLocaleUpperCase('tr');
const isDigit = (c: string) => c >= '0' && c <= '9';

function hasRepeat(s: string, n: number): boolean {
  let run = 1;
  for (let i = 1; i < s.length; i++) {
    run = s[i] === s[i - 1] ? run + 1 : 1;
    if (run >= n) return true;
  }
  return false;
}

function hasSequence(s: string, n: number): boolean {
  let up = 1;
  let down = 1;
  for (let i = 1; i < s.length; i++) {
    const a = s[i - 1];
    const b = s[i];
    const same = (isDigit(a) && isDigit(b)) || (isLetter(a) && isLetter(b));
    const d = b.charCodeAt(0) - a.charCodeAt(0);
    up = same && d === 1 ? up + 1 : 1;
    down = same && d === -1 ? down + 1 : 1;
    if (up >= n || down >= n) return true;
  }
  return false;
}

export interface PasswordCheck {
  ok: boolean;
  /** 0-4: göstergedeki dolu çubuk sayısı */
  score: number;
  label: string;
  /** Kurala uymuyorsa ilk sorun */
  problem: string | null;
  rules: { text: string; ok: boolean }[];
}

export function checkPassword(pw: string): PasswordCheck {
  const chars = [...pw];
  const lengthOk = pw.length >= 8;
  const mixOk = chars.some(isLetter) && chars.some(isDigit);
  const lower = pw.toLocaleLowerCase('tr');
  const commonOk = !COMMON.has(lower) && !COMMON.has(pw.toLowerCase());
  const patternOk = !hasRepeat(lower, 4) && !hasSequence(lower, 5);
  const rules = [
    { text: 'En az 8 karakter', ok: lengthOk },
    { text: 'Harf ve rakam birlikte', ok: mixOk },
    { text: 'Yaygın / tahmin edilebilir değil (12345, aaaa, sifre123…)', ok: pw.length > 0 && commonOk && patternOk },
  ];
  const ok = lengthOk && mixOk && commonOk && patternOk && pw.length <= 100;
  const problem = !lengthOk
    ? 'Şifre en az 8 karakter olmalı.'
    : !mixOk
      ? 'Şifre en az bir harf ve bir rakam içermeli.'
      : !commonOk
        ? 'Bu şifre çok yaygın ve kolay tahmin edilir; başka bir şifre seç.'
        : hasRepeat(lower, 4)
          ? 'Aynı karakteri art arda 4 kez kullanma (ör. aaaa, 1111).'
          : hasSequence(lower, 5)
            ? 'Şifrede 12345, abcde gibi sıralı karakterler olmasın.'
            : null;
  let score = 0;
  if (pw.length > 0) {
    score = 1;
    if (ok) {
      score = 2;
      const symbol = chars.some((c) => !isLetter(c) && !isDigit(c));
      const cases = chars.some((c) => isLetter(c) && c === c.toLocaleUpperCase('tr')) && chars.some((c) => isLetter(c) && c === c.toLocaleLowerCase('tr'));
      if (pw.length >= 10 && (symbol || cases)) score = 3;
      if (pw.length >= 12 && symbol && cases) score = 4;
    }
  }
  const label = ['', 'Zayıf', 'Yeterli', 'İyi', 'Güçlü'][score];
  return { ok, score, label, problem, rules };
}
