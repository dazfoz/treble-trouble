import type { Hit } from './types';
import { ORDER } from './hits';

/** Radii in millimetres on a regulation board. */
export const REAL = { ib: 6.35, ob: 15.9, t0: 99, t1: 107, d0: 162, d1: 170 };
/** Radii on our drawn board: narrow beds are widened so a fingertip can hit them. Outer edge stays at 170. */
export const DRAWN = { ib: 15, ob: 33, t0: 84, t1: 111, d0: 142, d1: 170 };
type Radii = typeof REAL;

export function hitAt(x: number, y: number, r: Radii): Hit {
  const d = Math.hypot(x, y);
  const at = { x, y };
  if (d <= r.ib) return { n: 25, m: 2, ...at };
  if (d <= r.ob) return { n: 25, m: 1, ...at };
  if (d > r.d1) return { n: 0, m: 0, ...at };
  const deg = (Math.atan2(x, -y) * 180 / Math.PI + 360 + 9) % 360;
  const n = ORDER[Math.floor(deg / 18) % 20];
  const m = d >= r.d0 ? 2 : d >= r.t0 && d <= r.t1 ? 3 : 1;
  return { n, m, ...at };
}

/** Centre of a bed. Singles aim at the fat outer part. */
export function centreOf(h: Hit, r: Radii): [number, number] {
  if (!h.m) return [0, -r.d1 - 14];
  if (h.n === 25) return h.m === 2 ? [0, 0] : [0, (r.ib + r.ob) / 2];
  const rad = h.m === 3 ? (r.t0 + r.t1) / 2 : h.m === 2 ? (r.d0 + r.d1) / 2 : (r.t1 + r.d0) / 2;
  const a = ORDER.indexOf(h.n) * 18 * Math.PI / 180;
  return [Math.sin(a) * rad, -Math.cos(a) * rad];
}

/** Map a point on a real board to the matching point on the drawn board. */
export function realToDrawn(x: number, y: number): [number, number] {
  const d = Math.hypot(x, y) || 1e-6;
  const a = [0, REAL.ib, REAL.ob, REAL.t0, REAL.t1, REAL.d0, REAL.d1];
  const b = [0, DRAWN.ib, DRAWN.ob, DRAWN.t0, DRAWN.t1, DRAWN.d0, DRAWN.d1];
  let out = 170 + Math.min(20, (d - 170) * 0.5);
  for (let i = 1; i < a.length; i++) if (d <= a[i]) { out = b[i - 1] + (d - a[i - 1]) / (a[i] - a[i - 1]) * (b[i] - b[i - 1]); break; }
  return [x / d * out, y / d * out];
}
