import type { GameDef, Hit } from '../../engine/types';
import { T } from '../../engine/hits';

export interface Golf {
  holes: number;
  card: number[][];        // [player][hole - 1]; missing = not played yet
  total: number[];
  lie: number;             // strokes the last dart of this turn is worth; 0 before the first dart
  aces: number[]; birdies: number[];
}
/** Strokes for a dart on hole n. */
export const strokes = (h: Hit, n: number) => h.m && h.n === n ? [0, 3, 1, 2][h.m] : 5;
export const NAMES: Record<number, string> = { 1: 'Hole in one', 2: 'Birdie', 3: 'Par', 5: 'In the sand' };

export const golf: GameDef<Golf> = {
  id: 'golf', name: 'Golf', tag: 'One number a hole. Fewest strokes wins.', group: 'classic', colour: 'teal', min: 1, max: 8, mins: '12 min',
  rules: {
    goal: 'Get round the course in the fewest strokes.',
    turn: [
      'Hole 1 is played on the 1s, hole 2 on the 2s, and so on.',
      'You have up to three darts at the hole’s number, but only your last dart counts.',
      'After your first or second dart you can press Stop here and keep that score. Throw again and the earlier dart is forgotten, for better or worse.',
    ],
    scoring: [['Double of the hole’s number', '1 stroke, a hole in one'], ['Treble', '2 strokes'], ['Single', '3 strokes'], ['Anything else, or off the board', '5 strokes']],
    win: 'When everyone has played the last hole, the fewest strokes wins. Players level on the lowest score share the win.',
    notes: [
      { q: 'I hit a single, threw again and missed. What do I score?', a: 'Five. Only the last dart you throw counts, so going again always risks what you had.' },
      { q: 'Do I have to press Stop here?', a: 'Only if you want to keep the score with darts in hand. A double ends the hole for you straight away, since it can’t be beaten, and your third dart always stands.' },
      { q: 'How many holes?', a: 'Nine, on 1 to 9. Choose 18 for a full round, on 1 to 18.' },
      { q: 'Does the bull count?', a: 'No. It’s 5 strokes like any other miss.' },
    ],
    tip: 'A single is par. With one dart left, think hard before you swap a safe 3 for a possible 5.',
  },
  options: [{ key: 'holes', label: 'Holes', def: 9, choices: [{ v: 9, label: '9' }, { v: 18, label: '18' }] }],
  init: g => ({ holes: Number(g.opts.holes), card: Array.from({ length: g.n }, () => []), total: Array(g.n).fill(0), lie: 0, aces: Array(g.n).fill(0), birdies: Array(g.n).fill(0) }),
  turnStart(s) { s.lie = 0; },
  dart(s, h, g) {
    s.lie = strokes(h, g.round);
    if (s.lie === 1) g.endTurn();
    else g.fx({ k: s.lie === 2 ? 'good' : s.lie === 3 ? 'tick' : 'splash' });
  },
  choices: (s, g) => g.darts.length && g.darts.length < g.dartsPerTurn && s.lie > 1 ? [{ v: 'stop', label: `Stop here on ${s.lie}` }] : [],
  choose(s, v, g) { g.endTurn(); },
  botChoice: s => s.lie <= 3 ? 'stop' : null,
  turnEnd(s, g) {
    const p = g.p, v = s.lie || 5;
    s.card[p][g.round - 1] = v; s.total[p] += v;
    if (v === 1) { s.aces[p]++; g.fx({ k: 'great', text: 'Hole in one!', say: 'Hole in one!' }); }
    else if (v === 2) { s.birdies[p]++; g.fx({ k: 'good', text: 'Birdie!', say: 'Birdie. Two.' }); }
    else g.fx({ k: v === 3 ? 'tick' : 'bad', say: v === 3 ? 'Par three' : 'Five' });
  },
  roundEnd(s, g) {
    if (g.round < s.holes) return;
    const low = Math.min(...s.total), w = s.total.flatMap((v, i) => v === low ? [i] : []);
    g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'A tie!' : 'Winner!', say: w.length > 1 ? 'It’s a tie!' : `${g.names[w[0]]} wins with ${low}` });
    g.win(w);
  },
  score: (s, p) => ({ main: s.total[p], sub: 'strokes' }),
  prompt: (s, g) => !g.darts.length ? `Hole ${g.round}: hit ${g.round}, double is best` : `On ${s.lie}. Throw again or stop`,
  paint: (s, g) => ({ lit: [String(g.round)] }),
  aim: (s, g) => T(g.round),
  stats: (s, p) => ({ 'Holes in one': s.aces[p], Birdies: s.birdies[p], 'Holes at par or better': s.card[p].filter(v => v <= 3).length }),
};
