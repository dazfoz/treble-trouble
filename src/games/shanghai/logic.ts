import type { GameDef, Hit } from '../../engine/types';
import { D, S, T, pts } from '../../engine/hits';

export interface Shanghai {
  rounds: number;
  score: number[];
  got: boolean[];        // single, double, treble of the target hit this turn
  turn: number;          // points this turn
  best: number[]; hits: number[]; thrown: number[];
  shanghai: number;      // player who did it, or -1
}

export const shanghai: GameDef<Shanghai> = {
  id: 'shanghai', name: 'Shanghai', tag: 'New number every round. Hit all three rings.', group: 'classic', colour: 'tomato', min: 1, max: 8, mins: '10 min',
  rules: {
    goal: 'Score the most on each round’s number, or win outright with a Shanghai.',
    turn: [
      'Round one is played on the 1s, round two on the 2s, and so on. The number for the round is lit on the board.',
      'Throw three darts at that number. Only darts in that number score.',
      'Hit the single, the double and the treble of the number in the same turn, in any order, and that’s a Shanghai: you win there and then.',
    ],
    scoring: [['Single of the round’s number', 'The number'], ['Double', 'Twice the number'], ['Treble', 'Three times the number'], ['Any other number, or the bull', 'Nothing']],
    win: 'A Shanghai wins the game on the spot. Otherwise the highest total after the last round wins, and players level on the top score share the win.',
    notes: [
      { q: 'Does the order of the single, double and treble matter?', a: 'No. Any order, as long as all three are with the three darts of one turn.' },
      { q: 'Do the players after a Shanghai get their turn?', a: 'No. The game ends the moment it’s thrown, whatever the scores are.' },
      { q: 'Two hits in the same ring?', a: 'They both score, but you need one of each ring for a Shanghai.' },
      { q: 'How long is a game?', a: 'Seven rounds, on 1 to 7. You can choose 10 rounds, or 20 to go right round the board.' },
    ],
    tip: 'The late rounds are worth far more than the early ones, so nobody is out of it until the end.',
  },
  options: [{ key: 'rounds', label: 'Rounds', def: 7, choices: [{ v: 7, label: '7' }, { v: 10, label: '10' }, { v: 20, label: '20' }], help: 'Round one is on the 1s, and the number goes up by one each round.' }],
  init: g => {
    const z = () => Array(g.n).fill(0);
    return { rounds: Number(g.opts.rounds), score: z(), got: [false, false, false], turn: 0, best: z(), hits: z(), thrown: z(), shanghai: -1 };
  },
  turnStart(s) { s.got = [false, false, false]; s.turn = 0; },
  dart(s, h, g) {
    const p = g.p;
    s.thrown[p]++;
    if (!h.m || h.n !== g.round) { g.fx({ k: 'bad' }); return; }
    s.hits[p]++; s.score[p] += pts(h); s.turn += pts(h); s.got[h.m - 1] = true;
    if (s.got.every(Boolean)) {
      s.shanghai = p; s.best[p] = Math.max(s.best[p], s.turn);
      g.fx({ k: 'win', text: 'Shanghai!', say: `Shanghai! ${g.names[p]} wins!` });
      g.win([p]); return;
    }
    g.fx({ k: h.m === 3 ? 'great' : h.m === 2 ? 'coin' : 'good', text: h.m === 3 ? `Treble ${h.n}!` : undefined });
  },
  turnEnd(s, g) {
    if (g.over) return;
    s.best[g.p] = Math.max(s.best[g.p], s.turn);
    g.fx({ k: 'tick', say: s.turn ? String(s.turn) : 'No score' });
  },
  roundEnd(s, g) {
    if (g.round < s.rounds) return;
    const top = Math.max(...s.score), w = s.score.flatMap((v, i) => v === top ? [i] : []);
    g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'A tie!' : 'Winner!', say: w.length > 1 ? 'It’s a tie!' : `${g.names[w[0]]} wins with ${top}` });
    g.win(w);
  },
  score: (s, p) => ({ main: s.score[p], sub: s.shanghai === p ? 'Shanghai!' : undefined }),
  prompt: (s, g) => {
    const need = ['single', 'double', 'treble'].filter((_, i) => !s.got[i]);
    return need.length === 1 && g.darts.length < 3 ? `${need[0][0].toUpperCase() + need[0].slice(1)} ${g.round} for a Shanghai!` : `Hit ${g.round}s. Round ${g.round} of ${s.rounds}`;
  },
  paint: (s, g) => ({ lit: [String(Math.min(20, g.round))] }),
  aim(s, g): Hit {
    const n = Math.min(20, g.round), left = 3 - g.darts.length, need = s.got.filter(x => !x).length;
    if (need > left || need === 3 || !s.got[2]) return T(n);
    return !s.got[0] ? S(n) : !s.got[1] ? D(n) : T(n);
  },
  stats: (s, p) => ({ 'Best round': s.best[p], 'Hit rate %': s.thrown[p] ? s.hits[p] / s.thrown[p] * 100 : 0, ...(s.shanghai === p ? { Shanghais: 1 } : {}) }),
};
