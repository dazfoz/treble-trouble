import type { G, GameDef, Hit } from '../../engine/types';
import { S, T, label, pts, segKey } from '../../engine/hits';
import { route } from '../x01/checkout';

/** ladder: the ten finishes, easiest first. res[p][r]: points won on rung r (0 = missed). left: what the thrower still needs. */
export interface Checkout { ladder: number[]; left: number; pts: number[]; res: number[][]; made: number[]; high: number[]; used: number[] }
export const RUNGS = 10;
const BANDS = [
  [16, 20, 32, 40], [8, 12, 24, 36], [45, 52, 56, 58], [61, 64, 65, 68, 72], [76, 78, 80, 81, 84],
  [86, 90, 92, 96, 98], [100, 101, 104, 107, 110], [111, 116, 120, 121, 124], [125, 130, 132, 136, 140], [141, 150, 160, 164, 167, 170],
];
const six = (g: G) => Number(g.opts.darts) === 6;
export const rung = (g: G) => Math.min(RUNGS, g.round);
/** Darts left in the current visit of three. */
const visit = (g: G) => 3 - g.darts.length % 3;

/** The suggested darts from here: a finish if there is one in this visit, otherwise one dart to set up a finish. */
export function plan(s: Checkout, g: G): { finish: boolean; darts: Hit[] } {
  const k = Math.min(visit(g), g.dartsPerTurn - g.darts.length), r = k > 0 ? route(s.left, k, 'double') : null;
  if (r) return { finish: true, darts: r };
  for (const h of [T(20), T(19), T(18), T(17), T(16), T(15), ...Array.from({ length: 20 }, (_, i) => S(20 - i))]) {
    const l = s.left - pts(h);
    if (l >= 2 && route(l, Math.max(1, k - 1 || 3), 'double')) return { finish: false, darts: [h] };
  }
  return { finish: false, darts: [s.left > 62 ? T(20) : S(1)] };
}

function miss(s: Checkout, g: G, bust: boolean) {
  s.res[g.p].push(0);
  g.fx(bust ? { k: 'bust', text: 'Bust!', say: 'Bust' } : { k: 'bad', text: 'Not this time', say: `${s.left} left` });
}

export const checkout: GameDef<Checkout> = {
  id: 'checkout', name: 'Checkout Trainer', tag: 'Ten finishes, each harder than the last.', group: 'practice', colour: 'sky', min: 1, max: 4, mins: '10 min',
  rules: {
    goal: 'Climb a ladder of ten finishes, taking out each one on a double, and score as many points as you can.',
    turn: [
      'Every round has one finish for everybody, shown on the ladder. They start easy and end with a monster.',
      'You get one visit of three darts to take it out, exactly as you would at the end of a leg of 501: reach zero, and the last dart must be a double.',
      'The screen suggests a route. You don’t have to follow it.',
      'Take it out and you score. Run out of darts or go bust and you score nothing for that rung.',
      'Either way, everybody moves up to the next rung.',
    ],
    scoring: [
      ['Finish on rung 1', '10 points'],
      ['Finish on a higher rung', '10 more for each rung, up to 100 on rung 10'],
      ['Each dart you didn’t need', '5 bonus points'],
      ['No finish', 'Nothing'],
    ],
    win: 'After the tenth rung the highest total wins, and equal totals share it. On your own you are playing for your best score.',
    notes: [
      { q: 'What counts as a bust?', a: 'Scoring more than you have left, leaving exactly 1, or reaching zero with a dart that isn’t a double. A bust ends your go at that rung at once, even if you had darts left.' },
      { q: 'Does the inner bull count as a double?', a: 'Yes. It is double 25, so you can finish on it.' },
      { q: 'What does six darts change?', a: 'You get two visits of three darts at each finish, with no pause between them. A bust still ends your go. The bonus is 5 for each of the six darts you didn’t need.' },
      { q: 'Is the ladder the same every game?', a: 'No. Each rung is picked from a band of finishes, so it stays fresh but always gets harder: one-dart doubles at the bottom, 141 and up at the top.' },
      { q: 'The screen says “set it up”. What does that mean?', a: 'There is no finish with the darts left in this visit, so the suggestion is the dart that leaves you the best finish.' },
    ],
    tip: 'On the big finishes, know your route before the first dart. If the first treble misses, the screen will show you the way home from where you are.',
  },
  options: [{ key: 'darts', label: 'Darts at each finish', def: 3, choices: [{ v: 3, label: '3 darts' }, { v: 6, label: '6 darts' }], help: 'Three is match practice. Six gives you a second visit while you learn the routes.' }],
  init(g) {
    const ladder = BANDS.map(b => b[g.int(b.length)]);
    return { ladder, left: ladder[0], pts: Array(g.n).fill(0), res: Array.from({ length: g.n }, () => []), made: Array(g.n).fill(0), high: Array(g.n).fill(0), used: Array(g.n).fill(0) };
  },
  turnStart(s, g) { s.left = s.ladder[rung(g) - 1]; if (six(g)) g.extraDarts(3); },
  dart(s, h, g) {
    const p = g.p, l = s.left - pts(h), r = rung(g);
    if (s.res[p].length >= r) return;
    if (l === 0 && h.m === 2) {
      const n = s.ladder[r - 1], spare = g.dartsPerTurn - g.darts.length, got = r * 10 + spare * 5;
      s.left = 0; s.pts[p] += got; s.res[p].push(got); s.made[p]++; s.high[p] = Math.max(s.high[p], n); s.used[p] += g.darts.length;
      g.fx({ k: n > 100 ? 'legwin' : 'great', text: n > 100 ? 'Big fish!' : `+${got}`, say: n > 100 ? `${n} checkout!` : 'Game shot' });
      g.endTurn();
    } else if (l < 2) { miss(s, g, true); g.endTurn(); }
    else s.left = l;
  },
  turnEnd(s, g) { if (s.res[g.p].length < rung(g)) miss(s, g, false); },
  roundEnd(s, g) {
    if (g.round < RUNGS) return;
    const best = Math.max(...s.pts), w = s.pts.flatMap((v, p) => v === best ? [p] : []);
    g.fx({ k: 'win', p: w[0], text: g.n === 1 ? `${best} points!` : w.length > 1 ? 'Shared win!' : `${g.names[w[0]]} wins!`, say: g.n === 1 ? `Top of the ladder. ${best} points` : w.length > 1 ? `It’s a tie on ${best}` : `${g.names[w[0]]} wins with ${best}` });
    g.win(w);
  },
  score: (s, p) => ({ main: s.pts[p], sub: `${s.made[p]} ${s.made[p] === 1 ? 'finish' : 'finishes'}` }),
  prompt(s, g) { const pl = plan(s, g); return pl.finish ? `${s.left} left: ${pl.darts.map(label).join(', ')}` : `${s.left} left: set it up with ${label(pl.darts[0])}`; },
  paint(s, g) { return { hint: true, lit: [segKey(plan(s, g).darts[0])] }; },
  aim: (s, g) => plan(s, g).darts[0],
  stats: (s, p) => ({ Points: s.pts[p], Finishes: s.made[p], 'Highest finish': s.high[p] }),
};
