import type { Hit } from '../../engine/types';
import { D, IB, OB, S, T, pts } from '../../engine/hits';

export type Out = 'straight' | 'double' | 'master';
const nums = Array.from({ length: 20 }, (_, i) => 20 - i);
/** Preferred doubles first: these leave another double when you miss inside. */
const DBL = [20, 16, 18, 12, 10, 8, 14, 6, 4, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1].map(D).concat(IB);
const SET = [...nums.map(T), OB, IB, ...nums.map(S), ...nums.map(D)];

const legalLast = (h: Hit, out: Out) => out === 'straight' || h.m === 2 || (out === 'master' && h.m === 3);

const memo = new Map<string, Hit[] | null>();
/** A sensible route to finish `n` in at most `darts`, or null if there isn't one. */
export function route(n: number, darts: number, out: Out): Hit[] | null {
  if (n <= 0 || n > 180 || (out !== 'straight' && n < 2)) return null;
  const k = `${n}/${darts}/${out}`;
  if (memo.has(k)) return memo.get(k)!;
  let best: Hit[] | null = null, cost = Infinity;
  const lasts = out === 'straight' ? [...nums.map(S), OB, ...DBL, ...nums.map(T)] : out === 'master' ? [...DBL, ...nums.map(T)] : DBL;
  const w = (h: Hit) => h.n === 25 ? h.m === 2 ? 14 : 5 : h.m === 1 ? 1 : h.m === 3 ? 3 + (20 - h.n) * 0.25 : 5.5;
  const last = (h: Hit) => w(h) + (h.m === 2 && h.n !== 25 ? DBL.findIndex(d => d.n === h.n) * 0.35 + (h.n < 4 ? 1.5 : 0) : 0);
  const tryIt = (r: Hit[]) => {
    const c = r.slice(0, -1).reduce((a, h) => a + w(h) + 4.5 + (h.m === 2 && h.n !== 25 ? 3 : 0), 0) + last(r[r.length - 1]);
    if (c < cost) { cost = c; best = r; }
  };
  for (const l of lasts) {
    if (!legalLast(l, out)) continue;
    const a = n - pts(l);
    if (a === 0) tryIt([l]);
    if (darts < 2 || a <= 0) continue;
    for (const h of SET) {
      const b = a - pts(h);
      if (b === 0) tryIt([h, l]);
      if (darts < 3 || b <= 0) continue;
      const first = b <= 20 ? S(b) : b === 25 ? OB : b === 50 ? IB : b % 3 === 0 && b <= 60 ? T(b / 3) : b % 2 === 0 && b <= 40 ? D(b / 2) : null;
      if (first) tryIt(pts(first) >= pts(h) ? [first, h, l] : [h, first, l]);
    }
  }
  memo.set(k, best);
  return best;
}
