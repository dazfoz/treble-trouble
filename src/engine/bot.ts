import type { Hit } from './types';
import { centreOf, hitAt, realToDrawn, REAL } from './geometry';

export interface BotLevel { id: string; name: string; avg: string; sigma: number }
/** sigma = spread of the throw in millimetres; averages are checked by tests/bot.test.ts */
export const BOTS: BotLevel[] = [
  { id: 'b1', name: 'Wonky Wendy', avg: '25', sigma: 34 },
  { id: 'b2', name: 'Pub Pete', avg: '32', sigma: 28 },
  { id: 'b3', name: 'League Lil', avg: '43', sigma: 20 },
  { id: 'b4', name: 'County Col', avg: '58', sigma: 14 },
  { id: 'b5', name: 'The Machine', avg: '90', sigma: 7.7 },
];

function gauss(r: () => number) {
  return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
}

/** Throw at a bed with human-shaped error on a regulation board, then place it on the drawn one. */
export function botThrow(target: Hit, sigma: number, r: () => number = Math.random): Hit {
  const [cx, cy] = centreOf(target, REAL);
  const x = cx + gauss(r) * sigma, y = cy + gauss(r) * sigma;
  const h = hitAt(x, y, REAL);
  const [dx, dy] = realToDrawn(x, y);
  return { n: h.n, m: h.m, x: Math.round(dx), y: Math.round(dy) };
}
