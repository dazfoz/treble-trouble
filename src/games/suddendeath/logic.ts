import type { GameDef } from '../../engine/types';
import { T, pts } from '../../engine/hits';

export const CAP = 20;
export interface SuddenDeath {
  lives: number[]; max: number;
  cur: number[];           // this round's totals; -1 = still to throw
  turn: number;
  fresh: boolean;          // the round has been judged; clear the totals when the next turn starts
  verdict: { round: number; kind: 'out' | 'life' | 'tie'; who: number[]; low: number } | null;
  drops: number;           // counts lives lost, to replay the animation
  total: number[]; best: number[]; survived: number[];
}
/** Lowest total thrown so far this round among players still in, and who has it. */
export function lowest(s: SuddenDeath, out: readonly boolean[]) {
  const done = s.cur.flatMap((v, i) => v >= 0 && !out[i] ? [i] : []);
  if (!done.length) return { low: -1, who: [] as number[] };
  const low = Math.min(...done.map(i => s.cur[i]));
  return { low, who: done.filter(i => s.cur[i] === low) };
}

export const suddendeath: GameDef<SuddenDeath> = {
  id: 'suddendeath', name: 'Sudden Death', tag: 'Lowest score each round is out.', group: 'classic', colour: 'grape', min: 3, max: 8, mins: '10 min',
  rules: {
    goal: 'Never be the lowest scorer in a round, and be the last player left in.',
    turn: [
      'Everyone throws three darts each round and adds them up.',
      'When the round is complete, the player with the lowest total is out.',
      'If two or more players tie for the lowest total, nobody goes out that round.',
      'Totals start again from nothing each round.',
    ],
    scoring: [['Your three darts', 'Added up as normal: doubles and trebles count, outer bull 25, inner bull 50'], ['Lowest total of the round, on your own', 'You’re out, or you lose a life'], ['Tied for the lowest total', 'Everyone is safe this round']],
    win: `The last player left in wins. If more than one player is still in after ${CAP} rounds, the one with the most lives wins, then the most points scored over the whole game, and if that’s level too they share it.`,
    notes: [
      { q: 'Does throwing first or last matter?', a: 'Nobody is out until the whole round has been thrown, so everyone gets their three darts. Throwing later just means you know the score you need.' },
      { q: 'What if everybody ties?', a: 'Then everybody is tied for lowest and nobody goes out. Play another round.' },
      { q: 'What does three lives change?', a: 'The lowest scorer loses a life instead of going straight out. You’re out when your third life goes.' },
      { q: 'Does the order change when someone goes out?', a: 'No. The players left keep throwing in the same order.' },
    ],
    tip: 'You don’t need to top score, you only need to beat one person. Throwing last? Aim for whatever keeps you off the bottom.',
  },
  options: [{ key: 'lives', label: 'Lives', def: 1, choices: [{ v: 1, label: 'One: lowest is out' }, { v: 3, label: 'Three lives' }] }],
  init: g => {
    const z = () => Array(g.n).fill(0), n = Number(g.opts.lives);
    return { lives: Array(g.n).fill(n), max: n, cur: Array(g.n).fill(-1), turn: 0, fresh: false, verdict: null, drops: 0, total: z(), best: z(), survived: z() };
  },
  turnStart(s) {
    if (s.fresh) { s.fresh = false; s.cur = s.cur.map(() => -1); }
    s.turn = 0;
  },
  dart(s, h, g) {
    s.turn += pts(h);
    if (pts(h) >= 50) g.fx({ k: 'great' }); else if (!h.m) g.fx({ k: 'bad' });
  },
  turnEnd(s, g) {
    const p = g.p, before = lowest(s, g.out), v = s.turn;
    s.cur[p] = v; s.total[p] += v; s.best[p] = Math.max(s.best[p], v);
    if (before.low >= 0 && v < before.low) g.fx({ k: 'alarm', text: 'Bottom!', say: `${v}. That’s the lowest so far` });
    else if (before.low >= 0 && v === before.low) g.fx({ k: 'tick', say: `${v}. Tied for lowest` });
    else g.fx({ k: before.low >= 0 ? 'good' : 'tick', say: String(v) });
  },
  roundEnd(s, g) {
    const { low, who } = lowest(s, g.out);
    const live = () => g.names.map((_, i) => i).filter(i => !g.out[i]);
    s.fresh = true;
    if (who.length === 1 && live().length > 1) {
      const q = who[0];
      s.lives[q]--; s.drops++;
      if (s.lives[q] <= 0) { g.eliminate(q); s.verdict = { round: g.round, kind: 'out', who, low }; g.fx({ k: 'out', p: q, text: `${g.names[q]} is out!`, say: `Lowest with ${low}. ${g.names[q]} is out` }); }
      else { s.verdict = { round: g.round, kind: 'life', who, low }; g.fx({ k: 'zap', p: q, text: 'Life lost!', say: `Lowest with ${low}. ${g.names[q]} loses a life` }); }
    } else { s.verdict = { round: g.round, kind: 'tie', who, low }; g.fx({ k: 'heal', p: who[0], text: 'Tied! All safe', say: 'Tied for lowest. Nobody goes out.' }); }
    const left = live();
    left.forEach(i => s.survived[i]++);
    if (left.length === 1) { g.fx({ k: 'win', p: left[0], text: 'Last one in!', say: `${g.names[left[0]]} is the last one standing!` }); g.win(left); return; }
    if (g.round >= CAP) {
      const key = (i: number) => s.lives[i] * 100000 + s.total[i], top = Math.max(...left.map(key)), w = left.filter(i => key(i) === top);
      g.fx({ k: 'win', p: w[0], text: 'Time!', say: w.length > 1 ? 'Out of rounds. It’s a tie!' : `Out of rounds. ${g.names[w[0]]} wins!` });
      g.win(w);
    }
  },
  score: (s, p, g) => ({ main: g.out[p] ? 'Out' : s.max > 1 ? s.lives[p] : 'In', sub: s.max > 1 && !g.out[p] ? 'lives' : undefined }),
  prompt(s, g) {
    const { low } = lowest(s, g.out);
    if (low < 0) return 'Score big. Lowest goes out';
    return s.turn > low ? 'Off the bottom. Keep scoring' : `Lowest so far is ${low}. Beat it`;
  },
  paint: () => ({ lit: ['T20'], hint: true }),
  aim: () => T(20),
  stats: (s, p) => ({ 'Rounds survived': s.survived[p], 'Best round': s.best[p] }),
};
