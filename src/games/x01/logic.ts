import type { G, GameDef, Hit, Rules } from '../../engine/types';
import { D, S, T, label, pts } from '../../engine/hits';
import { route, type Out } from './checkout';

export interface X01 {
  start: number; left: number[]; isIn: boolean[]; legs: number[]; sets: number[];
  from: number; fromIn: boolean;        // score and "in" state when the turn began
  scored: number[]; thrown: number[];   // for three-dart averages
  bestOut: number[]; high: number[]; tons: number[];
  last: number[]; starter: number; legOver: boolean; bust: boolean;
}

function legalIn(h: Hit, how: string | number) { return how === 'straight' || h.m === 2 || (how === 'master' && h.m === 3); }
const outOf = (g: G) => String(g.opts.out) as Out;

function resetLeg(s: X01, g: G) {
  s.left = s.left.map(() => s.start);
  s.isIn = s.isIn.map(() => g.opts.in === 'straight');
  s.last = s.last.map(() => -1);
}

function winLeg(s: X01, g: G) {
  const p = g.p;
  s.bestOut[p] = Math.max(s.bestOut[p], s.from);
  s.legs[p]++;
  s.legOver = true;
  const need = Number(g.opts.legs), sets = Number(g.opts.sets);
  if (s.legs[p] < need) {
    g.fx({ k: 'legwin', text: 'Game shot!', say: `Game shot! ${g.names[p]} takes the leg.` });
    return;
  }
  s.sets[p]++;
  if (s.sets[p] >= sets) {
    g.fx({ k: 'win', text: 'Game shot!', say: `Game shot, and the match! ${g.names[p]} wins!` });
    g.win([p]);
  } else {
    g.fx({ k: 'legwin', text: 'Set won!', say: `Game shot, and the set, to ${g.names[p]}!` });
    s.legs = s.legs.map(() => 0);
  }
}

const rules = (n: string): Rules => ({
  goal: `Start on ${n} and be the first to get down to exactly zero.`,
  turn: ['Throw three darts. Whatever you score comes off your total.', 'Keep going until you can reach zero this turn. The screen shows a route when there is one.', 'Your last dart must be a double, or the inner bull, unless you change how to finish.'],
  scoring: [['Single', 'The number'], ['Double', 'Twice the number'], ['Treble', 'Three times the number'], ['Outer bull', '25'], ['Inner bull', '50, and it counts as double 25']],
  win: 'The first player to hit exactly zero wins the leg on the spot. Win enough legs for a set, and enough sets for the match.',
  notes: [
    { q: 'What’s a bust?', a: 'Going below zero, landing on exactly 1 when you need a double or treble, or reaching zero on the wrong kind of bed. Your turn ends and your score goes back to where it was before the turn.' },
    { q: 'What’s the highest finish?', a: '170: treble 20, treble 20, inner bull. You can’t finish 169, 168, 166, 165, 163, 162 or 159 with three darts and a double.' },
    { q: 'Who starts the next leg?', a: 'It moves to the next player each leg.' },
    { q: 'What does double in mean?', a: 'Nothing scores until you hit a double. That dart counts.' },
  ],
  tip: 'Leave yourself 40 or 32. Miss inside double 20 or double 16 and you still have a double to go at.',
});

const RACE = [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) }));
function make(id: string, name: string, tag: string, start: number | null, colour: GameDef['colour'], mins: string): GameDef<X01> {
  return {
    id, name, tag, group: 'classic', colour, min: 1, max: 8, mins, rules: rules(start ? String(start) : 'your chosen score'),
    options: [
      ...(start ? [] : [{ key: 'start', label: 'Start from', def: 701, choices: [101, 170, 201, 401, 601, 701, 901, 1001].map(v => ({ v, label: String(v) })) }]),
      { key: 'out', label: 'To finish, hit', def: 'double', choices: [{ v: 'double', label: 'A double' }, { v: 'straight', label: 'Anything' }, { v: 'master', label: 'A double or treble' }], help: 'New to darts? Anything makes for a quicker game.' },
      { key: 'in', label: 'To start scoring, hit', def: 'straight', choices: [{ v: 'straight', label: 'Anything' }, { v: 'double', label: 'A double' }, { v: 'master', label: 'A double or treble' }] },
      { key: 'legs', label: 'Legs to win a set', def: 1, choices: RACE },
      { key: 'sets', label: 'Sets to win the match', def: 1, choices: RACE },
    ],
    init(g) {
      const z = () => Array(g.n).fill(0), st = start ?? Number(g.opts.start);
      return {
        start: st, left: Array(g.n).fill(st), isIn: Array(g.n).fill(g.opts.in === 'straight'), legs: z(), sets: z(), from: st, fromIn: false,
        scored: z(), thrown: z(), bestOut: z(), high: z(), tons: z(), last: Array(g.n).fill(-1), starter: g.p, legOver: false, bust: false,
      };
    },
    turnStart(s, g) {
      if (s.legOver) { s.legOver = false; resetLeg(s, g); }
      s.from = s.left[g.p]; s.fromIn = s.isIn[g.p]; s.bust = false;
    },
    dart(s, h, g) {
      const p = g.p;
      s.thrown[p]++;
      if (!s.isIn[p]) { if (!h.m || !legalIn(h, g.opts.in)) return; s.isIn[p] = true; }
      const left = s.left[p] - pts(h), out = outOf(g);
      const fin = out === 'straight' || h.m === 2 || (out === 'master' && h.m === 3);
      if (left < 0 || (left === 1 && out !== 'straight') || (left === 0 && !fin)) {
        s.left[p] = s.from; s.isIn[p] = s.fromIn; s.bust = true;
        g.fx({ k: 'bust', text: 'Bust!', say: 'Bust. No score.' });
        g.endTurn(); return;
      }
      s.left[p] = left;
      if (left === 0) { closeTurn(s, g); winLeg(s, g); g.endTurn(); }
    },
    turnEnd(s, g) {
      if (s.legOver) return;
      closeTurn(s, g);
      const v = s.last[g.p];
      if (s.bust) return;
      if (v === 180) g.fx({ k: 'great', text: '180!', say: 'One hundred and eighty!' });
      else if (v >= 100) g.fx({ k: 'great', text: `${v}!`, say: String(v) });
      else g.fx({ k: v > 0 ? 'good' : 'bad', say: v ? String(v) : 'No score' });
    },
    score: (s, p, g) => ({ main: s.left[p], sub: Number(g.opts.sets) > 1 ? `${s.sets[p]} sets, ${s.legs[p]} legs` : Number(g.opts.legs) > 1 ? `${s.legs[p]} legs` : undefined }),
    prompt(s, g) {
      if (!s.isIn[g.p]) return g.opts.in === 'double' ? 'Hit a double to start scoring' : 'Hit a double or treble to start';
      const r = plan(s, g);
      return r ? g.darts.length ? `Now ${r.map(label).join(', ')}` : `You need ${s.left[g.p]}` : 'Score as many as you can';
    },
    paint(s, g) { const r = s.isIn[g.p] ? plan(s, g) : null; return r ? { hint: true, lit: [r[0].n === 25 ? r[0].m === 2 ? 'IB' : 'OB' : 'SDT'[r[0].m - 1] + r[0].n] } : {}; },
    aim(s, g) {
      if (!s.isIn[g.p]) return D(16);
      const r = plan(s, g), left = s.left[g.p];
      if (r) return r[0];
      if (left > 62) return T(20);
      // no finish from here: leave an even number that is a double
      for (const n of [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]) if (left - n >= 2 && (left - n) % 2 === 0 && left - n <= 40) return S(n);
      return S(1);
    },
    checkTotal(s, v, g) {
      const p = g.p, out = outOf(g), left = s.left[p] - v;
      if (!s.isIn[p]) return 'Score dart by dart until you’re in';
      if (!Number.isInteger(v) || v > 180 || [179, 178, 176, 175, 173, 172, 169, 166, 163].includes(v)) return 'You can’t score that with three darts';
      if (left === 0 && !route(v, 3, out)) return 'You can’t finish that with three darts';
      return null;
    },
    total(s, v, g) {
      const p = g.p, left = s.left[p] - v;
      s.thrown[p] += 3;
      if (left < 0 || (left === 1 && g.opts.out !== 'straight')) { s.bust = true; g.fx({ k: 'bust', text: 'Bust!', say: 'Bust. No score.' }); return 0; }
      s.left[p] = left;
      if (left === 0) { closeTurn(s, g); winLeg(s, g); }
      return v;
    },
    stats: (s, p) => ({
      'Three-dart average': s.thrown[p] ? s.scored[p] / s.thrown[p] * 3 : 0, 'Best turn': s.high[p],
      'Scores of 100+': s.tons[p], ...(s.bestOut[p] ? { 'Best finish': s.bestOut[p] } : {}),
    }),
  };
}

function closeTurn(s: X01, g: G) {
  const v = s.bust ? 0 : s.from - s.left[g.p];
  s.last[g.p] = v; s.scored[g.p] += v;
  s.high[g.p] = Math.max(s.high[g.p], v);
  if (v >= 100) s.tons[g.p]++;
}
export function plan(s: X01, g: G): Hit[] | null {
  const d = g.dartsPerTurn - g.darts.length;
  return g.awaiting || g.over || d < 1 ? null : route(s.left[g.p], d, outOf(g));
}

export const x501 = make('501', '501', 'The big one. First to exactly zero.', 501, 'tomato', '15 min');
export const x301 = make('301', '301', 'The same race to zero, only quicker.', 301, 'mustard', '8 min');
export const xAny = make('x01', '701 and more', 'Pick any start from 101 to 1001.', null, 'grape', '20 min');
