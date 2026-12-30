import type { GameDef } from '../../engine/types';
import { T, pts } from '../../engine/hits';

export interface HighScore {
  rounds: number;
  score: number[];
  turn: number;          // this turn so far
  best: number[]; tons: number[]; thrown: number[];
  last: number[];        // previous turn total, -1 before the first
}

export const highscore: GameDef<HighScore> = {
  id: 'highscore', name: 'High Score', tag: 'Eight turns. Score as many as you can.', group: 'classic', colour: 'mustard', min: 1, max: 8, mins: '8 min',
  rules: {
    goal: 'Score more points than anyone else over a fixed number of rounds.',
    turn: ['Throw three darts anywhere on the board.', 'Everything you hit is added to your total. There’s nothing to aim at except big numbers.', 'After the last round the totals are compared.'],
    scoring: [['Single', 'The number'], ['Double', 'Twice the number'], ['Treble', 'Three times the number'], ['Outer bull', '25'], ['Inner bull', '50'], ['Off the board, or a bounce-out', 'Nothing']],
    win: 'The highest total after the last round wins. Players level on the top score share the win.',
    notes: [
      { q: 'What’s the most you can score?', a: '180 a turn, with three treble 20s. That’s 1440 over eight rounds.' },
      { q: 'How many rounds?', a: 'Eight, unless you change it to five or ten before you start.' },
      { q: 'Does everyone get the same number of turns?', a: 'Yes. The game only ends when the last player has thrown in the last round.' },
    ],
    tip: 'Treble 20 is the top score, but if you keep dropping into the 1 and the 5, try treble 19 instead.',
  },
  options: [{ key: 'rounds', label: 'Rounds', def: 8, choices: [{ v: 5, label: '5' }, { v: 8, label: '8' }, { v: 10, label: '10' }] }],
  init: g => {
    const z = () => Array(g.n).fill(0);
    return { rounds: Number(g.opts.rounds), score: z(), turn: 0, best: z(), tons: z(), thrown: z(), last: Array(g.n).fill(-1) };
  },
  turnStart(s) { s.turn = 0; },
  dart(s, h, g) {
    const v = pts(h);
    s.thrown[g.p]++; s.turn += v; s.score[g.p] += v;
    if (v >= 50) g.fx({ k: 'great', text: v === 60 ? 'Treble 20!' : v === 50 ? 'Bullseye!' : undefined });
    else if (v) g.fx({ k: v >= 20 ? 'coin' : 'good' });
    else g.fx({ k: 'bad' });
  },
  turnEnd(s, g) {
    const p = g.p, v = s.turn;
    s.last[p] = v; s.best[p] = Math.max(s.best[p], v);
    if (v >= 100) s.tons[p]++;
    if (v === 180) g.fx({ k: 'boom', text: '180!', say: 'One hundred and eighty!' });
    else if (v >= 100) g.fx({ k: 'great', text: `${v}!`, say: String(v) });
    else g.fx({ k: 'tick', say: v ? String(v) : 'No score' });
  },
  roundEnd(s, g) {
    if (g.round < s.rounds) return;
    const top = Math.max(...s.score), w = s.score.flatMap((v, i) => v === top ? [i] : []);
    g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'A tie!' : 'Top score!', say: w.length > 1 ? 'It’s a tie!' : `${g.names[w[0]]} wins with ${top}` });
    g.win(w);
  },
  score: (s, p) => ({ main: s.score[p], sub: s.last[p] >= 0 ? `Last turn ${s.last[p]}` : undefined }),
  prompt: (s, g) => g.round === s.rounds ? 'Last round! Score big' : `Score big. Round ${g.round} of ${s.rounds}`,
  paint: () => ({ lit: ['T20'], hint: true }),
  aim: () => T(20),
  stats: (s, p) => ({ 'Three-dart average': s.thrown[p] ? s.score[p] / s.thrown[p] * 3 : 0, 'Best turn': s.best[p], 'Scores of 100+': s.tons[p] }),
};
