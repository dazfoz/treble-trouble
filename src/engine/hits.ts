import type { Hit } from './types';

export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const MISS: Hit = { n: 0, m: 0 };

export const S = (n: number): Hit => ({ n, m: 1 });
export const D = (n: number): Hit => ({ n, m: 2 });
export const T = (n: number): Hit => ({ n, m: 3 });
export const OB: Hit = { n: 25, m: 1 };
export const IB: Hit = { n: 25, m: 2 };

export const pts = (h: Hit) => h.n * h.m;
export const isDouble = (h: Hit) => h.m === 2;

export function segKey(h: Hit): string {
  if (!h.m) return 'M';
  if (h.n === 25) return h.m === 2 ? 'IB' : 'OB';
  return 'SDT'[h.m - 1] + h.n;
}

/** Short label for a dart chip: "T20", "D16", "5", "Bull", "25", "Miss". */
export function label(h: Hit): string {
  if (!h.m) return 'Miss';
  if (h.n === 25) return h.m === 2 ? 'Bull' : '25';
  return h.m === 1 ? String(h.n) : 'DT'[h.m - 2] + h.n;
}

export function spoken(h: Hit): string {
  if (!h.m) return 'no score';
  if (h.n === 25) return h.m === 2 ? 'bullseye' : 'twenty five';
  return ['', 'double ', 'treble '][h.m - 1] + h.n;
}

/** Numbers either side on the board. */
export function neighbours(n: number): [number, number] {
  const i = ORDER.indexOf(n);
  return [ORDER[(i + 19) % 20], ORDER[(i + 1) % 20]];
}
