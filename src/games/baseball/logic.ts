import type { G, GameDef, Hit } from '../../engine/types';
import { IB, T } from '../../engine/hits';

export const INNINGS = 9, CAP = 15;
export interface Baseball {
  runs: number[][];        // [player][inning - 1]; missing = not batted yet
  total: number[];
  turn: number;            // runs this turn
  halved: boolean[];       // caught by the seventh-inning rule
  best: number[];
  extras: boolean;
}
const stretch = (g: G) => g.opts.seventh === 'yes';
export const runsFor = (h: Hit, inning: number) => !h.m ? 0 : inning > INNINGS ? (h.n === 25 ? h.m : 0) : h.n === inning ? h.m : 0;

export const baseball: GameDef<Baseball> = {
  id: 'baseball', name: 'Baseball', tag: 'Nine innings, nine numbers. Most runs wins.', group: 'classic', colour: 'sky', min: 1, max: 8, mins: '15 min',
  rules: {
    goal: 'Score the most runs over nine innings.',
    turn: [
      'There are nine innings. In the first inning everyone throws at the 1s, in the second at the 2s, and so on up to the 9s.',
      'Throw three darts at the inning’s number. Every dart in it scores runs.',
      'After nine innings the most runs wins. If the leaders are level, they play extra innings on the bull.',
    ],
    scoring: [['Single of the inning’s number', '1 run'], ['Double', '2 runs'], ['Treble', '3 runs'], ['Anything else', 'No runs'], ['Extra innings: outer bull', '1 run'], ['Extra innings: inner bull', '2 runs']],
    win: `The most runs after nine innings wins. If two or more players are level in the lead, only they carry on, one extra inning at a time on the bull, until one of them finishes an inning ahead. If they are still level after inning ${CAP}, they share the win.`,
    notes: [
      { q: 'What’s the most runs in an inning?', a: 'Nine, with three trebles. That’s a grand slam.' },
      { q: 'Who plays the extra innings?', a: 'Only the players tied for the lead. Everyone else has finished. Each extra inning is played in full, so everyone still in gets the same number of turns.' },
      { q: 'What does the seventh-inning option do?', a: 'If you score no runs in the seventh inning your total so far is halved, rounding down. It keeps the leader honest.' },
      { q: 'Does the bull count before extra innings?', a: 'No. In innings one to nine only that inning’s number scores.' },
    ],
    tip: 'Runs are runs: a single in the 1s is worth exactly the same as a single in the 9s, so don’t switch off early.',
  },
  options: [{ key: 'seventh', label: 'Seventh inning halves', def: 'no', choices: [{ v: 'no', label: 'No' }, { v: 'yes', label: 'Yes' }], help: 'Score nothing in the seventh inning and you lose half your runs.' }],
  init: g => ({ runs: Array.from({ length: g.n }, () => []), total: Array(g.n).fill(0), turn: 0, halved: Array(g.n).fill(false), best: Array(g.n).fill(0), extras: false }),
  turnStart(s) { s.turn = 0; },
  dart(s, h, g) {
    const r = runsFor(h, g.round);
    if (!r) { g.fx({ k: 'bad' }); return; }
    s.turn += r; s.total[g.p] += r;
    g.fx({ k: r === 3 ? 'great' : r === 2 ? 'coin' : 'good', text: r === 3 ? 'Triple!' : undefined });
  },
  turnEnd(s, g) {
    const p = g.p;
    s.runs[p][g.round - 1] = s.turn; s.best[p] = Math.max(s.best[p], s.turn);
    if (!s.turn && g.round === 7 && stretch(g) && s.total[p] > 0) {
      s.total[p] = Math.floor(s.total[p] / 2); s.halved[p] = true;
      g.fx({ k: 'bust', text: 'Halved!', say: `No runs in the seventh. Halved to ${s.total[p]}` });
    } else if (s.turn === 9) g.fx({ k: 'great', text: 'Grand slam!', say: 'Grand slam! Nine runs!' });
    else g.fx({ k: 'tick', say: s.turn ? `${s.turn} run${s.turn > 1 ? 's' : ''}` : 'No runs' });
  },
  roundEnd(s, g) {
    if (g.round < INNINGS) return;
    const live = g.names.map((_, i) => i).filter(i => !g.out[i]);
    const top = Math.max(...live.map(i => s.total[i])), lead = live.filter(i => s.total[i] === top);
    if (lead.length === 1 || g.round >= CAP) {
      g.fx({ k: 'win', p: lead[0], text: lead.length > 1 ? 'A tie!' : 'Ball game!', say: lead.length > 1 ? 'Still level. It’s a tie!' : `Ball game! ${g.names[lead[0]]} wins with ${top} runs` });
      g.win(lead); return;
    }
    live.forEach(i => { if (!lead.includes(i)) g.eliminate(i); });
    if (!s.extras) g.fx({ k: 'alarm', p: lead[0], text: 'Extra innings!', say: 'All square. Extra innings, on the bull.' });
    s.extras = true;
  },
  score: (s, p) => ({ main: s.total[p], sub: s.halved[p] ? 'Halved in the 7th' : undefined }),
  prompt: (s, g) => g.round > INNINGS ? 'Extra inning: hit the bull' : g.round === 7 && stretch(g) && !s.turn ? 'Hit a 7 or lose half your runs' : `Inning ${g.round}: hit ${g.round}s`,
  paint: (s, g) => ({ lit: [g.round > INNINGS ? '25' : String(g.round)] }),
  aim: (s, g) => g.round > INNINGS ? IB : T(g.round),
  stats: (s, p) => ({ Runs: s.total[p], 'Best inning': s.best[p] }),
};
