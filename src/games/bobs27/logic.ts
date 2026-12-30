import type { G, GameDef, Hit } from '../../engine/types';
import { D, IB } from '../../engine/hits';

/** row[p][r] = hits on round r's double (one entry per finished turn). Round 21 is the inner bull. */
export interface Bobs27 { pts: number[]; row: number[][]; hits: number[]; thrown: number[]; best: number[] }
export const ROUNDS = 21;
const keep = (g: G) => g.opts.out === 'no';
export const bed = (round: number): Hit => round > 20 ? IB : D(round);
export const worth = (round: number) => round > 20 ? 50 : round * 2;
export const bedName = (round: number) => round > 20 ? 'Bull' : 'D' + round;
const onIt = (h: Hit, round: number) => h.m === 2 && h.n === (round > 20 ? 25 : round);
export const turnHits = (g: G) => g.darts.filter(h => onIt(h, g.round)).length;

function finish(s: Bobs27, g: G) {
  const alive = g.names.flatMap((_, p) => g.out[p] ? [] : [p]);
  if (!alive.length) { g.win([]); return; }
  const best = Math.max(...alive.map(p => s.pts[p])), w = alive.filter(p => s.pts[p] === best);
  g.fx({ k: 'win', p: w[0], text: g.n === 1 ? `${best} points!` : w.length > 1 ? 'Shared win!' : `${g.names[w[0]]} wins!`, say: g.n === 1 ? `Finished on ${best}` : w.length > 1 ? `It’s a tie on ${best}` : `${g.names[w[0]]} wins with ${best}` });
  g.win(w);
}

export const bobs27: GameDef<Bobs27> = {
  id: 'bobs27', name: 'Bob’s 27', tag: 'Three darts at every double. Misses cost you.', group: 'practice', colour: 'mustard', min: 1, max: 8, mins: '15 min',
  rules: {
    goal: 'Start with 27 points and work round every double from 1 to 20, then the bull, ending with as many points as you can.',
    turn: [
      'Each round has one target for everybody: double 1 in round one, double 2 in round two, and so on up to double 20. Round 21 is the inner bull.',
      'Throw all three darts at the target.',
      'Every dart that hits it adds the value of that double to your score. Double 7 is worth 14 a hit.',
      'If none of your three darts hits it, you lose the value of that double once.',
      'If your score drops to zero or below, you are out.',
    ],
    scoring: [
      ['The round’s double', 'Add its value, for each dart that hits'],
      ['No hits in the turn', 'Take its value off, once'],
      ['Inner bull, in round 21', 'Add 50 for each hit. No hits costs 50'],
      ['Anything else', 'Nothing. Only the round’s double counts'],
    ],
    win: 'After the bull round the highest score wins, and equal scores share it. If every other player has gone out, the last player left wins straight away. On your own, finishing all 21 rounds is a win and going out is a loss.',
    notes: [
      { q: 'What is a good score?', a: 'Finishing at all is an achievement. Getting past 27 is good, 200 is club standard, and the highest possible is 1,437.' },
      { q: 'Does the single or treble of the number count?', a: 'No. Only the double, and only the double for that round.' },
      { q: 'Does the outer bull count in the last round?', a: 'No. It has to be the inner bull.' },
      { q: 'What does “keep going” change?', a: 'Nobody goes out. Scores can drop below zero and everybody plays all 21 rounds, which is better for practice.' },
      { q: 'How long can I survive without hitting anything?', a: 'Four rounds. Missing doubles 1 to 4 leaves you on 7, and missing double 5 as well puts you out.' },
    ],
    tip: 'The early doubles are worth little, but one hit on each keeps you alive. Don’t rush them.',
  },
  options: [{ key: 'out', label: 'At zero', def: 'yes', choices: [{ v: 'yes', label: 'You’re out' }, { v: 'no', label: 'Keep going' }], help: 'The proper game knocks you out when your score reaches zero.' }],
  init: g => ({ pts: Array(g.n).fill(27), row: Array.from({ length: g.n }, () => []), hits: Array(g.n).fill(0), thrown: Array(g.n).fill(0), best: Array(g.n).fill(27) }),
  dart(s, h, g) {
    const p = g.p;
    s.thrown[p]++;
    if (!onIt(h, g.round)) return;
    s.pts[p] += worth(g.round); s.hits[p]++; s.best[p] = Math.max(s.best[p], s.pts[p]);
    const k = turnHits(g);
    g.fx(k === 3 ? { k: 'great', text: 'All three!', say: 'All three!' } : { k: 'good', text: `+${worth(g.round)}`, say: g.round > 20 ? 'Bullseye!' : undefined });
  },
  turnEnd(s, g) {
    const p = g.p, k = turnHits(g);
    s.row[p].push(k);
    if (k) return;
    s.pts[p] -= worth(g.round);
    if (keep(g) || s.pts[p] > 0) { g.fx({ k: 'bad', text: `−${worth(g.round)}`, say: `Minus ${worth(g.round)}` }); return; }
    g.eliminate(p);
    g.fx({ k: 'out', text: `${g.names[p]} is out!`, say: `${g.names[p]} is out` });
    const alive = g.names.flatMap((_, i) => g.out[i] ? [] : [i]);
    if (alive.length <= 1 && (g.n === 1 || alive.length)) finish(s, g);
  },
  roundEnd(s, g) { if (g.round >= ROUNDS) finish(s, g); },
  score: (s, p, g) => ({ main: g.out[p] ? 'Out' : s.pts[p], sub: `${s.hits[p]} ${s.hits[p] === 1 ? 'double' : 'doubles'}` }),
  prompt: (_s, g) => g.round > 20 ? 'Three darts at the bullseye' : `Three darts at double ${g.round}`,
  paint: (_s, g) => ({ lit: [g.round > 20 ? 'IB' : 'D' + Math.min(20, g.round)] }),
  aim: (_s, g) => bed(Math.min(ROUNDS, g.round)),
  stats: (s, p) => ({ Score: s.pts[p], 'Doubles hit': s.hits[p], 'Hit rate %': s.thrown[p] ? s.hits[p] / s.thrown[p] * 100 : 0 }),
};
