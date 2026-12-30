import type { G, GameDef } from '../../engine/types';
import { S } from '../../engine/hits';

export interface Bingo {
  /** nine numbers per player, row by row */
  card: number[][];
  mark: boolean[][];
  stamp: number[][];    // bumped when a square is marked or rubbed out
  done: boolean[];      // has called bingo
  marks: number[]; rubs: number[];
  ticks: number; cap: number;
}
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const lines = (m: boolean[]) => LINES.filter(l => l.every(i => m[i])).length;
const dabbed = (m: boolean[]) => m.filter(Boolean).length;
const need = (g: G) => g.opts.win === 'full' ? 'full' : g.opts.win === 'two' ? 'two' : 'line';
export const has = (m: boolean[], g: G) => need(g) === 'full' ? dabbed(m) === 9 : lines(m) >= (need(g) === 'two' ? 2 : 1);

/** The unmarked square that does the most for a card: finishes lines first, then builds them. -1 if the card is full. */
export function bestSquare(m: boolean[]): number {
  let best = -1, bv = -1;
  for (let i = 0; i < 9; i++) {
    if (m[i]) continue;
    let v = 0;
    for (const l of LINES) if (l.includes(i)) { const k = l.filter(j => m[j]).length; v += k === 2 ? 100 : k === 1 ? 10 : 1; }
    if (v > bv) { bv = v; best = i; }
  }
  return best;
}
function dab(s: Bingo, p: number, i: number, g: G) {
  s.mark[p][i] = true; s.stamp[p][i] = ++s.ticks; s.marks[p]++;
  if (has(s.mark[p], g)) {
    s.done[p] = true;
    g.fx({ k: 'great', text: need(g) === 'full' ? 'Full house!' : 'Bingo!', say: `${need(g) === 'full' ? 'Full house' : 'Bingo'} for ${g.names[p]}!` });
    g.endTurn();
  } else g.fx({ k: 'pop' });
}
function finish(s: Bingo, g: G) {
  const all = g.names.map((_, p) => p);
  let w = all.filter(p => s.done[p]);
  if (!w.length) { const top = Math.max(...all.map(p => lines(s.mark[p]))); w = all.filter(p => lines(s.mark[p]) === top); }
  const most = Math.max(...w.map(p => dabbed(s.mark[p])));
  w = w.filter(p => dabbed(s.mark[p]) === most);
  g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'Shared bingo!' : 'House!', say: w.length > 1 ? 'It’s a shared win!' : `${g.names[w[0]]} wins the bingo` });
  g.win(w);
}

export const bingo: GameDef<Bingo> = {
  id: 'bingo', name: 'Dart Bingo', tag: 'Hit the numbers on your card. Eyes down.', group: 'party', colour: 'pink', min: 1, max: 8, mins: '8 min',
  rules: {
    goal: 'Be the first to dab off a winning pattern on your bingo card by hitting its numbers.',
    turn: [
      'Everyone gets their own card of nine different numbers from 1 to 20. Your unmarked numbers are lit on the board.',
      'Hit a number on your card to dab it off. Numbers that aren’t on your card do nothing for you.',
      'A double or treble also rubs that number out on every rival’s card that has it dabbed.',
      'Complete the winning pattern and you call bingo, which ends your turn.',
    ],
    scoring: [
      ['Any hit on a number on your card', 'Dabs it'],
      ['Double or treble of any number', 'Dabs yours if you have it, and rubs it out on rivals’ cards'],
      ['Outer or inner bull', 'A free dab on the square that helps your card most'],
      ['Number not on your card, or already dabbed', 'Nothing (unless it’s a double or treble)'],
    ],
    win: 'When someone calls bingo the round is played out, so everyone has had the same number of turns. If only one player has bingo they win. If more than one has it, the one with the most squares dabbed wins, and if that’s level they share it.',
    notes: [
      { q: 'What counts as a line?', a: 'Three in a row across, down or corner to corner. Two lines means any two of those eight; they can cross. Full house is all nine squares.' },
      { q: 'Can my bingo be rubbed out?', a: 'No. Once you’ve called bingo your card is safe while the round is played out.' },
      { q: 'Which square does a bull dab?', a: 'One that finishes a line if there is one, otherwise the one that sits in the most part-made lines.' },
      { q: 'Does my double rub out my own square?', a: 'No, only rivals’ squares. If the number is on your card your double dabs it as usual.' },
      { q: 'What does the rubbing out option change?', a: 'Turn it off and doubles and trebles are just ordinary hits, so nobody can touch your card.' },
      { q: 'Is there a round limit?', a: 'Yes, 20 rounds. If nobody has called bingo by then, the most lines wins, then the most squares dabbed, and after that it’s shared.' },
    ],
    tip: 'The middle square sits in four lines. Get it early and keep an eye on who’s one away: a well-placed double sets them back.',
  },
  options: [
    { key: 'win', label: 'Bingo is', def: 'full', choices: [{ v: 'line', label: 'One line' }, { v: 'two', label: 'Two lines' }, { v: 'full', label: 'Full house' }], help: 'One line is a quick game, full house a long one.' },
    { key: 'rub', label: 'Doubles and trebles rub out', def: 'yes', choices: [{ v: 'yes', label: 'Yes' }, { v: 'no', label: 'No' }], help: 'Lets you wipe a number off rivals’ cards.' },
  ],
  init(g) {
    const card = g.names.map(() => {
      const pool = Array.from({ length: 20 }, (_, i) => i + 1), c: number[] = [];
      for (let i = 0; i < 9; i++) c.push(pool.splice(g.int(pool.length), 1)[0]);
      return c;
    });
    const grid = <T,>(v: T) => g.names.map(() => Array<T>(9).fill(v));
    return { card, mark: grid(false), stamp: grid(0), done: Array(g.n).fill(false), marks: Array(g.n).fill(0), rubs: Array(g.n).fill(0), ticks: 0, cap: 20 };
  },
  dart(s, h, g) {
    const p = g.p;
    if (!h.m) return;
    if (h.n === 25) { const i = bestSquare(s.mark[p]); if (i >= 0) dab(s, p, i, g); return; }
    if (h.m > 1 && g.opts.rub !== 'no') {
      for (let q = 0; q < g.n; q++) {
        const i = s.card[q].indexOf(h.n);
        if (q === p || s.done[q] || i < 0 || !s.mark[q][i]) continue;
        s.mark[q][i] = false; s.stamp[q][i] = ++s.ticks; s.rubs[p]++;
        g.fx({ k: 'zap', p: q, text: 'Rubbed out!' });
      }
    }
    const i = s.card[p].indexOf(h.n);
    if (i >= 0 && !s.mark[p][i]) dab(s, p, i, g);
  },
  roundEnd(s, g) { if (s.done.some(Boolean) || g.round >= s.cap) finish(s, g); },
  score: (s, p) => { const l = lines(s.mark[p]); return { main: dabbed(s.mark[p]), sub: s.done[p] ? 'Bingo!' : l === 1 ? '1 line' : `${l} lines` }; },
  prompt(s, g) {
    const p = g.p, m = s.mark[p];
    const win = s.card[p].filter((_, i) => !m[i] && has(m.map((v, j) => v || j === i), g));
    if (win.length) return `One away! Hit ${win.slice(0, 4).join(' or ')}`;
    return s.done.some(Boolean) ? 'Last chance to match the bingo' : 'Hit the numbers on your card';
  },
  paint(s, g) { const p = g.p; return { lit: s.card[p].filter((_, i) => !s.mark[p][i]).map(String) }; },
  aim(s, g) { const p = g.p, i = bestSquare(s.mark[p]); return S(s.card[p][i < 0 ? 0 : i]); },
  stats: (s, p) => ({ 'Squares dabbed': s.marks[p], Lines: lines(s.mark[p]), 'Rubbed out': s.rubs[p] }),
};
