import type { G, GameDef, Hit } from '../../engine/types';
import { ORDER, S } from '../../engine/hits';

export const LAST = 50;
/** foot -> top */
export const LADDERS: Record<number, number> = { 4: 18, 9: 30, 21: 40, 26: 35, 33: 47 };
/** head -> tail */
export const SNAKES: Record<number, number> = { 15: 7, 28: 13, 38: 23, 45: 24, 49: 31 };
/** Squares for a single on the lit number; doubles and trebles are two and three times this. */
export const STEP = 2;
const BUMP = 3, CAP = 25;

export interface Snakes {
  at: number[]; lit: number; was: number[];
  /** how each counter last moved: from, the square it landed on before any snake or ladder, and a tick to replay the animation */
  trail: { from: number; via: number; ev: number }[];
  ev: number; from: number; home: number[]; used: number[]; ladders: number[]; best: number[]; bumps: number[];
}
export const landing = (sq: number) => LADDERS[sq] ?? SNAKES[sq] ?? sq;
function stepFor(s: Snakes, h: Hit) {
  if (!h.m) return 0;
  if (h.n === 25) return h.m === 2 ? 10 : 5;
  return h.n === s.lit ? STEP * h.m : 1;
}
/** Everyone gets the same number of turns: of those who finished this round, the fewest darts wins. */
function finish(home: number[], used: number[], g: G) {
  const few = Math.min(...home.map(p => used[p])), w = home.filter(p => used[p] === few), name = `${g.names[w[0]]} wins!`;
  g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'Dead heat!' : name.length <= 16 ? name : 'Winner!', say: w.length > 1 ? 'A dead heat! They share the win.' : name });
  g.win(w);
}
const leaders = (s: Snakes) => { const top = Math.max(...s.at); return s.at.flatMap((a, i) => a === top ? [i] : []); };

export const snakes: GameDef<Snakes> = {
  id: 'snakes', name: 'Snakes and Ladders', tag: 'Hit your lit number to climb the board.', group: 'party', colour: 'lime', min: 1, max: 8, mins: '12 min',
  rules: {
    goal: 'Be the first counter to reach square 50 at the top of the board.',
    turn: [
      'Everyone starts off the board. Each turn a new number lights up just for you.',
      'Every dart moves your counter straight away: the lit number moves you furthest, any other number creeps you on one square.',
      'Land on the foot of a ladder and you climb it. Land on a snake’s head and you slide down to its tail.',
      'Land on a rival’s square and they are bumped back 3 squares.',
    ],
    scoring: [
      ['Lit number, single', 'Move 2 squares'], ['Lit number, double', 'Move 4 squares'], ['Lit number, treble', 'Move 6 squares'],
      ['Any other number', 'Move 1 square'], ['Outer bull', 'Move 5 squares'], ['Inner bull', 'Move 10 squares'], ['Off the board', 'Stay where you are'],
    ],
    win: 'Reach square 50 and you’re home. You don’t need an exact throw. Everyone gets the same number of turns, so the round is played out. If someone else also finishes in that round, whoever needed fewer darts that turn wins, and if that’s level too they share it. If nobody is home after 25 rounds, whoever is furthest up the board wins, and players level on the same square share it.',
    notes: [
      { q: 'Do snakes and ladders count in the middle of a turn?', a: 'Yes. Each dart is its own move, so you can climb a ladder with one dart and meet a snake with the next.' },
      { q: 'What if a bump puts someone on a snake or a ladder?', a: 'Nothing more happens. Snakes, ladders and bumps only work for the counter that was moved by a dart. A bumped counter never goes back further than square 1.' },
      { q: 'Does a double or treble of another number move me further?', a: 'No. Only the lit number is worth more for doubles and trebles. Any other number is one square whatever the ring.' },
      { q: 'Can I pick a small move on purpose?', a: 'Yes, and it’s good play. If a single on your lit number would land you on a snake, throw at any other number to creep on by one instead.' },
    ],
    tip: 'Count the squares before you throw. One square on from a snake’s head might be the foot of a ladder.',
  },
  init: g => {
    const z = () => Array(g.n).fill(0);
    return { at: z(), lit: 0, was: z(), trail: Array.from({ length: g.n }, () => ({ from: 0, via: 0, ev: 0 })), ev: 0, from: 0, home: [], used: z(), ladders: z(), best: z(), bumps: z() };
  },
  turnStart(s, g) {
    let n = 1 + g.int(20);
    while (n === s.was[g.p]) n = 1 + g.int(20);
    s.lit = s.was[g.p] = n; s.from = s.at[g.p];
  },
  dart(s, h, g) {
    const p = g.p, step = stepFor(s, h);
    if (!step) return;
    const from = s.at[p], via = Math.min(LAST, from + step), to = landing(via);
    s.at[p] = to; s.trail[p] = { from, via, ev: ++s.ev };
    if (to > via) { s.ladders[p]++; g.fx({ k: 'climb', text: 'Up the ladder!', say: `Up the ladder to ${to}` }); }
    else if (to < via) g.fx({ k: 'slide', text: 'Snake!', say: `Snake! Down to ${to}` });
    else if (step > 1) g.fx({ k: 'good' });
    else g.fx({ k: 'tick' });
    if (to >= LAST) { s.home.push(p); s.used[p] = g.darts.length; g.fx({ k: 'great', text: 'Home!', say: `${g.names[p]} is home!` }); g.endTurn(); return; }
    for (let q = 0; q < g.n; q++) if (q !== p && s.at[q] === to) {
      const back = Math.max(1, to - BUMP);
      s.trail[q] = { from: to, via: back, ev: ++s.ev }; s.at[q] = back; s.bumps[p]++;
      g.fx({ k: 'zap', p: q, text: 'Bumped!', say: `${g.names[q]} is bumped back` });
    }
  },
  turnEnd(s, g) { s.best[g.p] = Math.max(s.best[g.p], s.at[g.p] - s.from); },
  roundEnd(s, g) {
    if (s.home.length) {
      finish(s.home, s.used, g); return;
    }
    if (g.round < CAP) return;
    const w = leaders(s);
    g.fx({ k: 'win', p: w[0], text: 'Time’s up!', say: 'Time’s up. Furthest up the board wins.' });
    g.win(w);
  },
  score: (s, p) => ({ main: s.at[p], sub: s.at[p] >= LAST ? 'Home!' : `${LAST - s.at[p]} to go` }),
  prompt: s => s.home.length ? `Last chance! Hit ${s.lit}` : `Hit ${s.lit} to climb`,
  paint: s => ({ lit: [String(s.lit)] }),
  aim(s, g) {
    const at = s.at[g.p], end = (k: number) => landing(Math.min(LAST, at + k));
    // creep one square instead when the big move lands on a snake, or the small one finds a ladder
    if (end(1) > end(STEP)) return S(ORDER[(ORDER.indexOf(s.lit) + 10) % 20]);
    return S(s.lit);
  },
  stats: (s, p) => ({ 'Ladders climbed': s.ladders[p], 'Best turn (squares)': s.best[p], 'Rivals bumped': s.bumps[p] }),
};
