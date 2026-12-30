import type { GameDef, Hit } from '../../engine/types';
import { D, IB, T, pts } from '../../engine/hits';

export interface Target { k: 'n' | 'd' | 't' | 'b'; n?: number; name: string; short: string }
export const TARGETS: Target[] = [
  { k: 'n', n: 20, name: '20', short: '20' }, { k: 'n', n: 16, name: '16', short: '16' }, { k: 'd', name: 'any double', short: 'Dbl' },
  { k: 'n', n: 17, name: '17', short: '17' }, { k: 'n', n: 18, name: '18', short: '18' }, { k: 't', name: 'any treble', short: 'Tbl' },
  { k: 'n', n: 19, name: '19', short: '19' }, { k: 'n', n: 20, name: '20', short: '20' }, { k: 'b', name: 'the bull', short: 'Bull' },
];
export interface HalveIt {
  score: number[];
  turn: number;            // points this turn
  hits: number;            // darts on target this turn
  from: number;            // total when the turn began
  halved: number[];        // times halved
  chop: number;            // counts halvings, to replay the chop animation
  chopped: number;         // player last halved, or -1
  best: number[]; safe: number[];
}
export const targetOf = (round: number) => TARGETS[Math.min(TARGETS.length, round) - 1];
export function onTarget(h: Hit, t: Target) {
  if (!h.m) return false;
  return t.k === 'n' ? h.n === t.n : t.k === 'd' ? h.m === 2 : t.k === 't' ? h.m === 3 : h.n === 25;
}

export const halveit: GameDef<HalveIt> = {
  id: 'halveit', name: 'Halve-It', tag: 'Hit the target or lose half your score.', group: 'classic', colour: 'tangerine', min: 1, max: 8, mins: '10 min',
  rules: {
    goal: 'Build the biggest total over nine targets, and never miss one completely.',
    turn: [
      'Each round has one target for everybody. In order: 20, 16, any double, 17, 18, any treble, 19, 20, the bull.',
      'Throw three darts at it. Every dart that hits the target adds its value to your total.',
      'Miss the target with all three darts and your total is cut in half.',
    ],
    scoring: [
      ['A number round (20, 16, 17, 18, 19)', 'Single scores the number, double twice, treble three times'],
      ['Any double', 'Any double on the board scores its value. The inner bull counts, for 50'],
      ['Any treble', 'Any treble on the board scores its value'],
      ['The bull', 'Outer bull 25, inner bull 50'],
      ['No darts on the target', 'Your total is halved'],
    ],
    win: 'The highest total after the ninth round, on the bull, wins. Players level on the top score share the win.',
    notes: [
      { q: 'What happens to an odd total?', a: 'It’s halved and rounded down, so 75 becomes 37.' },
      { q: 'Does one hit save me?', a: 'Yes. One dart on the target is enough to keep your total, and all three can score.' },
      { q: 'I’m on nothing. Can I be halved?', a: 'Half of nothing is nothing, so a miss in the first round costs you no points, just the chance to score.' },
      { q: 'Does the outer bull count as a double?', a: 'No. Only the inner bull is a double, worth 50.' },
    ],
    tip: 'When you’ve a big total, get one safe dart on the target before you go for the treble.',
  },
  init: g => {
    const z = () => Array(g.n).fill(0);
    return { score: z(), turn: 0, hits: 0, from: 0, halved: z(), chop: 0, chopped: -1, best: z(), safe: z() };
  },
  turnStart(s, g) { s.turn = 0; s.hits = 0; s.from = s.score[g.p]; },
  dart(s, h, g) {
    const t = targetOf(g.round);
    if (!onTarget(h, t)) return;
    s.hits++; s.turn += pts(h); s.score[g.p] += pts(h);
    g.fx({ k: h.m === 3 || (h.n === 25 && h.m === 2) ? 'great' : s.hits === 1 ? 'heal' : 'good', text: s.hits === 1 && s.from > 0 ? 'Safe!' : undefined });
  },
  turnEnd(s, g) {
    const p = g.p;
    if (s.hits) {
      s.safe[p]++; s.best[p] = Math.max(s.best[p], s.turn);
      g.fx({ k: 'tick', say: String(s.turn) });
      return;
    }
    const was = s.score[p];
    s.score[p] = Math.floor(was / 2); s.halved[p]++;
    if (was > 0) { s.chop++; s.chopped = p; g.fx({ k: 'bust', text: 'Halved!', say: `Halved! Down to ${s.score[p]}` }); }
    else g.fx({ k: 'bad', say: 'No score' });
  },
  roundEnd(s, g) {
    if (g.round < TARGETS.length) return;
    const top = Math.max(...s.score), w = s.score.flatMap((v, i) => v === top ? [i] : []);
    g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'A tie!' : 'Winner!', say: w.length > 1 ? 'It’s a tie!' : `${g.names[w[0]]} wins with ${top}` });
    g.win(w);
  },
  score: (s, p) => ({ main: s.score[p], sub: s.halved[p] ? `Halved ${s.halved[p]} time${s.halved[p] > 1 ? 's' : ''}` : undefined }),
  prompt(s, g) {
    const t = targetOf(g.round);
    return s.hits ? `Safe. More on ${t.name}` : `Hit ${t.name} or be halved`;
  },
  paint(s, g) {
    const t = targetOf(g.round), all = Array.from({ length: 20 }, (_, i) => i + 1);
    return { lit: t.k === 'n' ? [String(t.n)] : t.k === 'd' ? [...all.map(n => 'D' + n), 'IB'] : t.k === 't' ? all.map(n => 'T' + n) : ['25'] };
  },
  aim(s, g): Hit {
    const t = targetOf(g.round);
    return t.k === 'n' ? T(t.n!) : t.k === 'd' ? D(20) : t.k === 't' ? T(20) : IB;
  },
  stats: (s, p) => ({ 'Best round': s.best[p], 'Targets hit': s.safe[p], 'Final total': s.score[p] }),
};
