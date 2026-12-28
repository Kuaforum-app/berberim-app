export function sayiMetni(n: number): string | null {
  if (n <= 0) return null;
  if (n >= 10) return '9+';
  return String(n);
}
