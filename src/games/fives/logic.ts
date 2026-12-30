import type { G, GameDef, Hit } from '../../engine/types';
import { S, T, pts, segKey } from '../../engine/hits';

export interface Fives { pts: number[]; counted: number[]; turns: number[]; best: number[]; last: string[] }
export const GOAL = 51, CAP = 25;
const exact = (g: G) => g.opts.finish !== 'over';
export const sum = (g: G) => g.darts.reduce((a, h) => a + pts(h), 0);
/** The most this turn's total may still grow by without overshooting. */
export const room = (s: Fives, g: G) => exact(g) ? (GOAL - s.pts[g.p]) * 5 - sum(g) : Infinity;
const BEDS: Hit[] = [...Array.from({ length: 20 }, (_, i) => [S(i + 1), { n: i + 1, m: 2 } as Hit, T(i + 1)]).flat(), { n: 25, m: 1 }, { n: 25, m: 2 }];
/** Beds that would make the turn total divide by five (and not overshoot). */
export const fixers = (s: Fives, g: G) => { const t = sum(g), r = room(s, g); return BEDS.filter(h => (t + pts(h)) % 5 === 0 && pts(h) <= r); };

function top(s: Fives, g: G) {
  const best = Math.max(...s.pts), w = s.pts.flatMap((v, i) => v === best ? [i] : []);
  g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'Shared win!' : `${g.names[w[0]]} wins!`, say: w.length > 1 ? 'Time’s up. It’s a tie' : `Time’s up. ${g.names[w[0]]} wins with ${best}` });
  g.win(w);
}

export const fives: GameDef<Fives> = {
  id: 'fives', name: 'Fifty-One by Fives', tag: 'Only turn totals that divide by five count.', group: 'classic', colour: 'teal', min: 1, max: 8, mins: '15 min',
  rules: {
    goal: 'Be first to 51 points, where a turn only scores if its three-dart total divides exactly by five.',
    turn: [
      'Throw three darts and add them up in the usual way.',
      'If the total divides by five you score the total divided by five. So 45 scores 9 points and 100 scores 20.',
      'If the total does not divide by five the turn scores nothing.',
      'All three darts must score. A dart that misses the board, or isn’t thrown, wipes out the whole turn.',
    ],
    scoring: [
      ['Total divides by five', 'Score the total divided by five'],
      ['Any other total', 'No score'],
      ['A dart misses the board', 'No score, and the turn ends there'],
      ['Bulls', 'Outer bull counts 25 and inner bull 50, like any other dart'],
    ],
    win: `The first player to reach exactly 51 wins on the spot. If nobody has done it after ${CAP} rounds, the highest score wins and equal scores share it.`,
    notes: [
      { q: 'I need 3 points and my darts add up to 20. What happens?', a: 'In the exact game 20 would give you 4 points, which is too many, so the turn scores nothing. You need the darts to add up to exactly 15.' },
      { q: 'What does “51 or more” change?', a: 'You don’t need an exact finish: any scoring turn that takes you to 51 or past it wins.' },
      { q: 'Can I win with fewer than three darts?', a: 'No. The total is only worked out after the third dart, and all three have to score.' },
      { q: 'What does the lit board mean on my last dart?', a: 'Those are the beds that would make your total divide by five without taking you past 51.' },
    ],
    tip: 'Throw two at the 20s, then use the last dart to fix the total. Numbers ending in 5 or 0 never spoil a good total.',
  },
  options: [{ key: 'finish', label: 'Finish', def: 'exact', choices: [{ v: 'exact', label: 'Exactly 51' }, { v: 'over', label: '51 or more' }], help: 'An exact finish is the proper pub game. 51 or more is quicker.' }],
  init: g => ({ pts: Array(g.n).fill(0), counted: Array(g.n).fill(0), turns: Array(g.n).fill(0), best: Array(g.n).fill(0), last: Array(g.n).fill('') }),
  dart(_s, h, g) { if (!h.m) g.endTurn(); },
  turnEnd(s, g) {
    const p = g.p, t = sum(g), got = t / 5;
    s.turns[p]++;
    if (g.darts.length < 3 || g.darts.some(h => !h.m)) { s.last[p] = 'Missed'; g.fx({ k: 'bust', text: 'Missed!', say: 'A miss. No score' }); return; }
    if (t % 5) { s.last[p] = `${t} doesn’t go`; g.fx({ k: 'bad', text: 'No score', say: `${t}. No score` }); return; }
    if (exact(g) && s.pts[p] + got > GOAL) { s.last[p] = `${got} is too many`; g.fx({ k: 'bust', text: 'Too many!', say: `${got} is too many` }); return; }
    s.pts[p] += got; s.counted[p]++; s.best[p] = Math.max(s.best[p], got); s.last[p] = `+${got}`;
    if (s.pts[p] >= GOAL) { g.fx({ k: 'win', text: 'Fifty-one!', say: `Fifty-one! ${g.names[p]} wins` }); g.win([p]); return; }
    g.fx({ k: got >= 15 ? 'great' : 'coin', text: `+${got}`, say: `${t}, scores ${got}` });
  },
  roundEnd(s, g) { if (g.round >= CAP) top(s, g); },
  score: (s, p) => ({ main: s.pts[p], sub: `${GOAL - s.pts[p]} to go` }),
  prompt(s, g) {
    const k = 3 - g.darts.length, t = sum(g);
    if (k === 3) return 'Make a total that divides by five';
    if (k === 2) return `${t} so far. Keep it on the board`;
    const f = fixers(s, g).filter(h => h.m === 1 && h.n <= 20).map(h => h.n);
    return f.length ? `${t} so far. Hit ${f.slice(0, 4).join(', ')}` : `${t} so far. Nothing fits`;
  },
  paint(s, g) { return g.darts.length === 2 ? { lit: fixers(s, g).map(segKey) } : {}; },
  aim(s, g) {
    const k = 3 - g.darts.length, t = sum(g), r = room(s, g);
    if (k > 1) return r >= 120 ? T(20) : S(Math.max(1, Math.min(20, r - (k - 1))));
    for (let n = 20; n >= 1; n--) if ((t + n) % 5 === 0 && n <= r) return S(n);
    return S(20);
  },
  stats: (s, p) => ({ Points: s.pts[p], 'Best turn': s.best[p], 'Scoring turns %': s.turns[p] ? s.counted[p] / s.turns[p] * 100 : 0 }),
};
